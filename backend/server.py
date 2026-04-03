from fastapi import FastAPI, APIRouter, UploadFile, File, HTTPException
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone
import io
from PyPDF2 import PdfReader
from docx import Document
from emergentintegrations.llm.chat import LlmChat, UserMessage
import openpyxl
from openpyxl.styles import Font, PatternFill

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Models
class Candidate(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: str
    phone: str
    skills: List[str] = []
    experience: str = ""
    education: str = ""
    cv_text: str = ""
    ai_summary: str = ""
    role_suitability: str = ""
    status: str = "pending"  # pending, selected, rejected, hold
    interview_status: str = "not_started"  # not_started, scheduled, completed
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class InterviewMessage(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    interview_id: str
    role: str  # user or assistant
    content: str
    timestamp: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class Interview(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    candidate_id: str
    candidate_name: str
    status: str = "in_progress"  # in_progress, completed
    started_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    completed_at: Optional[str] = None
    evaluation: Optional[dict] = None

class Evaluation(BaseModel):
    communication_skills: int
    confidence: int
    domain_knowledge: int
    overall_fit: int
    final_score: float
    selection_status: str
    feedback_summary: str

class MessageRequest(BaseModel):
    interview_id: str
    message: str

class StartInterviewRequest(BaseModel):
    candidate_id: str

class EvaluateRequest(BaseModel):
    interview_id: str

class MockEmailRequest(BaseModel):
    candidate_email: str
    candidate_name: str
    subject: str

# Helper function to extract text from PDF
def extract_text_from_pdf(file_content: bytes) -> str:
    try:
        pdf_file = io.BytesIO(file_content)
        reader = PdfReader(pdf_file)
        text = ""
        for page in reader.pages:
            text += page.extract_text()
        return text
    except Exception as e:
        logging.error(f"PDF extraction error: {str(e)}")
        return ""

# Helper function to extract text from DOCX
def extract_text_from_docx(file_content: bytes) -> str:
    try:
        docx_file = io.BytesIO(file_content)
        doc = Document(docx_file)
        text = "\n".join([para.text for para in doc.paragraphs])
        return text
    except Exception as e:
        logging.error(f"DOCX extraction error: {str(e)}")
        return ""

# Helper function to parse CV using AI
async def parse_cv_with_ai(cv_text: str) -> dict:
    try:
        chat = LlmChat(
            api_key=os.environ['EMERGENT_LLM_KEY'],
            session_id=f"cv_parse_{uuid.uuid4()}",
            system_message="You are an AI assistant that extracts structured information from CVs."
        ).with_model("openai", "gpt-5.2")
        
        prompt = f"""Extract the following information from this CV and return it in this exact JSON format:
{{
  "name": "candidate name",
  "email": "email address",
  "phone": "phone number",
  "skills": ["skill1", "skill2"],
  "experience": "brief experience summary",
  "education": "education details",
  "summary": "2-3 sentence AI summary of the candidate",
  "role_suitability": "Front Office OR F&B OR Housekeeping OR Other (choose based on experience)"
}}

CV Text:
{cv_text[:3000]}

Provide only the JSON, no additional text."""
        
        message = UserMessage(text=prompt)
        response = await chat.send_message(message)
        
        # Parse the JSON response
        import json
        response_text = response.strip()
        if response_text.startswith("```json"):
            response_text = response_text[7:-3].strip()
        elif response_text.startswith("```"):
            response_text = response_text[3:-3].strip()
        
        parsed_data = json.loads(response_text)
        return parsed_data
    except Exception as e:
        logging.error(f"AI parsing error: {str(e)}")
        return {
            "name": "Unknown",
            "email": "",
            "phone": "",
            "skills": [],
            "experience": "",
            "education": "",
            "summary": "Error parsing CV",
            "role_suitability": "Other"
        }

# Routes
@api_router.get("/")
async def root():
    return {"message": "Interview Automation System API"}

@api_router.post("/candidates/upload")
async def upload_cv(file: UploadFile = File(...)):
    try:
        # Read file content
        file_content = await file.read()
        
        # Extract text based on file type
        if file.filename.lower().endswith('.pdf'):
            cv_text = extract_text_from_pdf(file_content)
        elif file.filename.lower().endswith('.docx'):
            cv_text = extract_text_from_docx(file_content)
        else:
            raise HTTPException(status_code=400, detail="Only PDF and DOCX files are supported")
        
        if not cv_text:
            raise HTTPException(status_code=400, detail="Could not extract text from file")
        
        # Parse CV with AI
        parsed_data = await parse_cv_with_ai(cv_text)
        
        # Create candidate
        candidate = Candidate(
            name=parsed_data.get("name", "Unknown"),
            email=parsed_data.get("email", ""),
            phone=parsed_data.get("phone", ""),
            skills=parsed_data.get("skills", []),
            experience=parsed_data.get("experience", ""),
            education=parsed_data.get("education", ""),
            cv_text=cv_text[:5000],
            ai_summary=parsed_data.get("summary", ""),
            role_suitability=parsed_data.get("role_suitability", "Other")
        )
        
        # Save to database
        doc = candidate.model_dump()
        await db.candidates.insert_one(doc)
        
        return candidate
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Upload error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error processing file: {str(e)}")

@api_router.get("/candidates", response_model=List[Candidate])
async def get_candidates(status: Optional[str] = None):
    try:
        query = {}
        if status and status != "all":
            query["status"] = status
        
        candidates = await db.candidates.find(query, {"_id": 0}).to_list(1000)
        return candidates
    except Exception as e:
        logging.error(f"Get candidates error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/candidates/{candidate_id}", response_model=Candidate)
async def get_candidate(candidate_id: str):
    try:
        candidate = await db.candidates.find_one({"id": candidate_id}, {"_id": 0})
        if not candidate:
            raise HTTPException(status_code=404, detail="Candidate not found")
        return candidate
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Get candidate error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/interviews/start", response_model=Interview)
async def start_interview(request: StartInterviewRequest):
    try:
        # Get candidate
        candidate = await db.candidates.find_one({"id": request.candidate_id}, {"_id": 0})
        if not candidate:
            raise HTTPException(status_code=404, detail="Candidate not found")
        
        # Create interview
        interview = Interview(
            candidate_id=request.candidate_id,
            candidate_name=candidate["name"]
        )
        
        # Save interview
        doc = interview.model_dump()
        await db.interviews.insert_one(doc)
        
        # Update candidate status
        await db.candidates.update_one(
            {"id": request.candidate_id},
            {"$set": {"interview_status": "completed"}}
        )
        
        # Generate initial AI greeting
        chat = LlmChat(
            api_key=os.environ['EMERGENT_LLM_KEY'],
            session_id=interview.id,
            system_message=f"""You are an AI interviewer for a hospitality group. You are interviewing {candidate['name']} for a {candidate['role_suitability']} position.

Candidate Background:
- Experience: {candidate['experience']}
- Skills: {', '.join(candidate['skills'])}
- Education: {candidate['education']}

Conduct a professional interview focusing on:
1. Guest handling and customer service
2. Communication skills
3. Situational questions relevant to hospitality
4. Experience-based questions

Be warm, professional, and ask one question at a time. Keep questions clear and relevant to hospitality industry."""
        ).with_model("openai", "gpt-5.2")
        
        greeting_message = UserMessage(text="Start the interview with a warm greeting and ask the first question.")
        greeting_response = await chat.send_message(greeting_message)
        
        # Save AI greeting
        ai_message = InterviewMessage(
            interview_id=interview.id,
            role="assistant",
            content=greeting_response
        )
        await db.messages.insert_one(ai_message.model_dump())
        
        return interview
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Start interview error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/interviews/message")
async def send_message(request: MessageRequest):
    try:
        # Get interview
        interview = await db.interviews.find_one({"id": request.interview_id}, {"_id": 0})
        if not interview:
            raise HTTPException(status_code=404, detail="Interview not found")
        
        # Save user message
        user_message = InterviewMessage(
            interview_id=request.interview_id,
            role="user",
            content=request.message
        )
        await db.messages.insert_one(user_message.model_dump())
        
        # Get candidate for context
        candidate = await db.candidates.find_one({"id": interview["candidate_id"]}, {"_id": 0})
        
        # Generate AI response
        chat = LlmChat(
            api_key=os.environ['EMERGENT_LLM_KEY'],
            session_id=request.interview_id,
            system_message=f"""You are an AI interviewer for a hospitality group. You are interviewing {candidate['name']} for a {candidate['role_suitability']} position.

Candidate Background:
- Experience: {candidate['experience']}
- Skills: {', '.join(candidate['skills'])}
- Education: {candidate['education']}

Conduct a professional interview focusing on:
1. Guest handling and customer service
2. Communication skills
3. Situational questions relevant to hospitality
4. Experience-based questions

Be warm, professional, and ask one question at a time. After 5-6 questions, politely end the interview."""
        ).with_model("openai", "gpt-5.2")
        
        ai_response_message = UserMessage(text=request.message)
        ai_response = await chat.send_message(ai_response_message)
        
        # Save AI response
        ai_message = InterviewMessage(
            interview_id=request.interview_id,
            role="assistant",
            content=ai_response
        )
        await db.messages.insert_one(ai_message.model_dump())
        
        return {"response": ai_response}
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Send message error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/interviews/{interview_id}/messages", response_model=List[InterviewMessage])
async def get_interview_messages(interview_id: str):
    try:
        messages = await db.messages.find({"interview_id": interview_id}, {"_id": 0}).to_list(1000)
        return messages
    except Exception as e:
        logging.error(f"Get messages error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/interviews/evaluate")
async def evaluate_interview(request: EvaluateRequest):
    try:
        # Get interview and messages
        interview = await db.interviews.find_one({"id": request.interview_id}, {"_id": 0})
        if not interview:
            raise HTTPException(status_code=404, detail="Interview not found")
        
        messages = await db.messages.find({"interview_id": request.interview_id}, {"_id": 0}).to_list(1000)
        
        # Get candidate
        candidate = await db.candidates.find_one({"id": interview["candidate_id"]}, {"_id": 0})
        
        # Build conversation history
        conversation = "\n".join([f"{msg['role'].upper()}: {msg['content']}" for msg in messages])
        
        # Generate evaluation using AI
        chat = LlmChat(
            api_key=os.environ['EMERGENT_LLM_KEY'],
            session_id=f"eval_{uuid.uuid4()}",
            system_message="You are an expert HR evaluator for the hospitality industry."
        ).with_model("openai", "gpt-5.2")
        
        eval_prompt = f"""Evaluate this candidate interview for a {candidate['role_suitability']} position in a hospitality group.

Interview Conversation:
{conversation}

Provide evaluation in this exact JSON format:
{{
  "communication_skills": 0-10,
  "confidence": 0-10,
  "domain_knowledge": 0-10,
  "overall_fit": 0-10,
  "final_score": average of above scores,
  "selection_status": "Selected" OR "Rejected" OR "Hold" (based on final_score: >7=Selected, 5-7=Hold, <5=Rejected),
  "feedback_summary": "2-3 sentences of constructive feedback"
}}

Provide only the JSON, no additional text."""
        
        eval_message = UserMessage(text=eval_prompt)
        eval_response = await chat.send_message(eval_message)
        
        # Parse evaluation
        import json
        eval_text = eval_response.strip()
        if eval_text.startswith("```json"):
            eval_text = eval_text[7:-3].strip()
        elif eval_text.startswith("```"):
            eval_text = eval_text[3:-3].strip()
        
        evaluation = json.loads(eval_text)
        
        # Update interview
        await db.interviews.update_one(
            {"id": request.interview_id},
            {
                "$set": {
                    "status": "completed",
                    "completed_at": datetime.now(timezone.utc).isoformat(),
                    "evaluation": evaluation
                }
            }
        )
        
        # Update candidate status
        await db.candidates.update_one(
            {"id": interview["candidate_id"]},
            {"$set": {"status": evaluation["selection_status"].lower()}}
        )
        
        return evaluation
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Evaluate error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/interviews", response_model=List[Interview])
async def get_interviews():
    try:
        interviews = await db.interviews.find({}, {"_id": 0}).to_list(1000)
        return interviews
    except Exception as e:
        logging.error(f"Get interviews error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/email/mock-send")
async def mock_send_email(request: MockEmailRequest):
    # Mock email sending for testing
    logging.info(f"MOCK EMAIL: To {request.candidate_email}, Subject: {request.subject}")
    return {
        "status": "success",
        "message": f"Mock email sent to {request.candidate_name} ({request.candidate_email})",
        "note": "This is a mock email. Real email integration will be added later."
    }

@api_router.get("/export/candidates")
async def export_candidates():
    try:
        # Get all candidates
        candidates = await db.candidates.find({}, {"_id": 0}).to_list(1000)
        
        # Create Excel workbook
        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = "Candidates"
        
        # Headers
        headers = ["Name", "Email", "Phone", "Skills", "Experience", "Education", 
                   "Role Suitability", "Status", "Interview Status", "AI Summary", "Created At"]
        ws.append(headers)
        
        # Style headers
        for cell in ws[1]:
            cell.font = Font(bold=True)
            cell.fill = PatternFill(start_color="1B3B36", end_color="1B3B36", fill_type="solid")
        
        # Add data
        for candidate in candidates:
            ws.append([
                candidate.get("name", ""),
                candidate.get("email", ""),
                candidate.get("phone", ""),
                ", ".join(candidate.get("skills", [])),
                candidate.get("experience", ""),
                candidate.get("education", ""),
                candidate.get("role_suitability", ""),
                candidate.get("status", ""),
                candidate.get("interview_status", ""),
                candidate.get("ai_summary", ""),
                candidate.get("created_at", "")
            ])
        
        # Save to BytesIO
        excel_file = io.BytesIO()
        wb.save(excel_file)
        excel_file.seek(0)
        
        return StreamingResponse(
            excel_file,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": "attachment; filename=candidates.xlsx"}
        )
    except Exception as e:
        logging.error(f"Export error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/stats")
async def get_stats():
    try:
        total_candidates = await db.candidates.count_documents({})
        selected = await db.candidates.count_documents({"status": "selected"})
        rejected = await db.candidates.count_documents({"status": "rejected"})
        hold = await db.candidates.count_documents({"status": "hold"})
        pending = await db.candidates.count_documents({"status": "pending"})
        total_interviews = await db.interviews.count_documents({})
        
        return {
            "total_candidates": total_candidates,
            "selected": selected,
            "rejected": rejected,
            "hold": hold,
            "pending": pending,
            "total_interviews": total_interviews
        }
    except Exception as e:
        logging.error(f"Get stats error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()