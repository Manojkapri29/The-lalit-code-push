import requests
import sys
import json
import io
from datetime import datetime

class InterviewSystemTester:
    def __init__(self, base_url="https://interview-automation.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.candidate_id = None
        self.interview_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, files=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {}
        
        if files is None:
            headers['Content-Type'] = 'application/json'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers)
            elif method == 'POST':
                if files:
                    response = requests.post(url, data=data, files=files)
                else:
                    response = requests.post(url, json=data, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    print(f"   Response: {json.dumps(response_data, indent=2)[:200]}...")
                    return True, response_data
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error: {error_data}")
                except:
                    print(f"   Error: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test root API endpoint"""
        return self.run_test("Root API", "GET", "", 200)

    def test_stats_endpoint(self):
        """Test stats endpoint"""
        return self.run_test("Get Stats", "GET", "stats", 200)

    def test_get_candidates_empty(self):
        """Test getting candidates when empty"""
        return self.run_test("Get Candidates (Empty)", "GET", "candidates", 200)

    def test_cv_upload(self):
        """Test CV upload functionality"""
        # Create a simple DOCX file using python-docx
        try:
            from docx import Document
            
            # Create a new document
            doc = Document()
            doc.add_heading('John Doe', 0)
            doc.add_heading('Software Engineer', level=1)
            
            doc.add_paragraph('Contact Information:')
            doc.add_paragraph('Email: john.doe@example.com')
            doc.add_paragraph('Phone: +1-555-123-4567')
            
            doc.add_paragraph('Experience:')
            doc.add_paragraph('- 5 years of experience in hospitality industry')
            doc.add_paragraph('- Front desk operations at luxury hotels')
            doc.add_paragraph('- Customer service excellence')
            doc.add_paragraph('- Guest relations management')
            
            doc.add_paragraph('Skills:')
            doc.add_paragraph('Customer Service, Communication, Problem Solving, Hotel Management Systems')
            
            doc.add_paragraph('Education:')
            doc.add_paragraph('Bachelor\'s Degree in Hospitality Management, University of Tourism, 2018')
            
            # Save to BytesIO
            docx_buffer = io.BytesIO()
            doc.save(docx_buffer)
            docx_buffer.seek(0)
            
            files = {'file': ('test_resume.docx', docx_buffer, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')}
            
            success, response = self.run_test(
                "Upload CV",
                "POST", 
                "candidates/upload",
                200,
                files=files
            )
            
            if success and 'id' in response:
                self.candidate_id = response['id']
                print(f"   Candidate ID: {self.candidate_id}")
            
            return success, response
            
        except ImportError:
            print("❌ python-docx not available, skipping CV upload test")
            return False, {}

    def test_get_candidates_with_data(self):
        """Test getting candidates after upload"""
        return self.run_test("Get Candidates (With Data)", "GET", "candidates", 200)

    def test_get_candidate_by_id(self):
        """Test getting specific candidate"""
        if not self.candidate_id:
            print("❌ Skipping - No candidate ID available")
            return False, {}
        
        return self.run_test(
            "Get Candidate by ID",
            "GET",
            f"candidates/{self.candidate_id}",
            200
        )

    def test_start_interview(self):
        """Test starting an interview"""
        if not self.candidate_id:
            print("❌ Skipping - No candidate ID available")
            return False, {}
        
        success, response = self.run_test(
            "Start Interview",
            "POST",
            "interviews/start",
            200,
            data={"candidate_id": self.candidate_id}
        )
        
        if success and 'id' in response:
            self.interview_id = response['id']
            print(f"   Interview ID: {self.interview_id}")
        
        return success, response

    def test_get_interview_messages(self):
        """Test getting interview messages"""
        if not self.interview_id:
            print("❌ Skipping - No interview ID available")
            return False, {}
        
        return self.run_test(
            "Get Interview Messages",
            "GET",
            f"interviews/{self.interview_id}/messages",
            200
        )

    def test_send_message(self):
        """Test sending a message in interview"""
        if not self.interview_id:
            print("❌ Skipping - No interview ID available")
            return False, {}
        
        return self.run_test(
            "Send Message",
            "POST",
            "interviews/message",
            200,
            data={
                "interview_id": self.interview_id,
                "message": "Hello, I'm excited about this opportunity in hospitality. I have 3 years of experience in customer service."
            }
        )

    def test_evaluate_interview(self):
        """Test interview evaluation"""
        if not self.interview_id:
            print("❌ Skipping - No interview ID available")
            return False, {}
        
        return self.run_test(
            "Evaluate Interview",
            "POST",
            "interviews/evaluate",
            200,
            data={"interview_id": self.interview_id}
        )

    def test_get_interviews(self):
        """Test getting all interviews"""
        return self.run_test("Get All Interviews", "GET", "interviews", 200)

    def test_mock_email(self):
        """Test mock email functionality"""
        return self.run_test(
            "Mock Email Send",
            "POST",
            "email/mock-send",
            200,
            data={
                "candidate_email": "test@example.com",
                "candidate_name": "Test Candidate",
                "subject": "Interview Invitation"
            }
        )

    def test_export_candidates(self):
        """Test export candidates functionality"""
        success, _ = self.run_test("Export Candidates", "GET", "export/candidates", 200)
        return success, {}

def main():
    print("🚀 Starting Interview Automation System API Tests")
    print("=" * 60)
    
    tester = InterviewSystemTester()
    
    # Test sequence
    test_sequence = [
        ("Root API Endpoint", tester.test_root_endpoint),
        ("Stats Endpoint", tester.test_stats_endpoint),
        ("Get Candidates (Empty)", tester.test_get_candidates_empty),
        ("CV Upload", tester.test_cv_upload),
        ("Get Candidates (With Data)", tester.test_get_candidates_with_data),
        ("Get Candidate by ID", tester.test_get_candidate_by_id),
        ("Start Interview", tester.test_start_interview),
        ("Get Interview Messages", tester.test_get_interview_messages),
        ("Send Message", tester.test_send_message),
        ("Evaluate Interview", tester.test_evaluate_interview),
        ("Get All Interviews", tester.test_get_interviews),
        ("Mock Email", tester.test_mock_email),
        ("Export Candidates", tester.test_export_candidates),
    ]
    
    failed_tests = []
    
    for test_name, test_func in test_sequence:
        try:
            success, _ = test_func()
            if not success:
                failed_tests.append(test_name)
        except Exception as e:
            print(f"❌ {test_name} - Exception: {str(e)}")
            failed_tests.append(test_name)
    
    # Print summary
    print("\n" + "=" * 60)
    print("📊 TEST SUMMARY")
    print("=" * 60)
    print(f"Total Tests: {tester.tests_run}")
    print(f"Passed: {tester.tests_passed}")
    print(f"Failed: {tester.tests_run - tester.tests_passed}")
    print(f"Success Rate: {(tester.tests_passed / tester.tests_run * 100):.1f}%")
    
    if failed_tests:
        print(f"\n❌ Failed Tests:")
        for test in failed_tests:
            print(f"   - {test}")
    else:
        print(f"\n✅ All tests passed!")
    
    return 0 if len(failed_tests) == 0 else 1

if __name__ == "__main__":
    sys.exit(main())