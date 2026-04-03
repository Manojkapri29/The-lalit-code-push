import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { Send, Loader2, ArrowLeft, Award } from "lucide-react";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Interview = () => {
  const { candidateId } = useParams();
  const navigate = useNavigate();
  const [candidate, setCandidate] = useState(null);
  const [interview, setInterview] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    fetchCandidate();
  }, [candidateId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchCandidate = async () => {
    try {
      const response = await axios.get(`${API}/candidates/${candidateId}`);
      setCandidate(response.data);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching candidate:", error);
      toast.error("Failed to load candidate");
      navigate("/candidates");
    }
  };

  const startInterview = async () => {
    try {
      const response = await axios.post(`${API}/interviews/start`, {
        candidate_id: candidateId,
      });
      setInterview(response.data);
      
      // Fetch initial messages
      const messagesResponse = await axios.get(`${API}/interviews/${response.data.id}/messages`);
      setMessages(messagesResponse.data);
    } catch (error) {
      console.error("Error starting interview:", error);
      toast.error("Failed to start interview");
    }
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || !interview) return;

    const userMessage = inputMessage;
    setInputMessage("");
    setSending(true);

    // Add user message to UI immediately
    const tempUserMessage = {
      id: Date.now().toString(),
      role: "user",
      content: userMessage,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMessage]);

    try {
      const response = await axios.post(`${API}/interviews/message`, {
        interview_id: interview.id,
        message: userMessage,
      });

      // Add AI response
      const aiMessage = {
        id: Date.now().toString() + "-ai",
        role: "assistant",
        content: response.data.response,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, aiMessage]);
    } catch (error) {
      console.error("Error sending message:", error);
      toast.error("Failed to send message");
    } finally {
      setSending(false);
    }
  };

  const handleEvaluate = async () => {
    if (!interview) return;

    setEvaluating(true);
    try {
      const response = await axios.post(`${API}/interviews/evaluate`, {
        interview_id: interview.id,
      });
      setEvaluation(response.data);
      toast.success("Interview evaluated successfully!");
    } catch (error) {
      console.error("Error evaluating:", error);
      toast.error("Failed to evaluate interview");
    } finally {
      setEvaluating(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-[#8A948F]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
          Loading...
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <div className="bg-white border-b border-[#E2E0D8] p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate("/candidates")}
              data-testid="back-to-candidates-button"
              className="text-[#5C6863] hover:text-[#1B3B36] transition-colors"
            >
              <ArrowLeft className="w-6 h-6" strokeWidth={1.5} />
            </button>
            <div>
              <h1
                className="text-2xl sm:text-3xl font-medium tracking-tight text-[#1B3B36]"
                style={{ fontFamily: "'Outfit', sans-serif" }}
              >
                Interview: {candidate?.name}
              </h1>
              <p className="text-sm text-[#8A948F]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                Role: {candidate?.role_suitability}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {interview && !evaluation && (
              <button
                onClick={handleEvaluate}
                disabled={evaluating || messages.length < 4}
                data-testid="evaluate-interview-button"
                className="px-6 py-3 bg-[#C2785B] text-white rounded-md hover:bg-[#A9654C] disabled:bg-[#E2E0D8] disabled:text-[#8A948F] disabled:cursor-not-allowed transition-colors flex items-center gap-2"
              >
                {evaluating ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Evaluating...
                  </>
                ) : (
                  <>
                    <Award className="w-5 h-5" strokeWidth={1.5} />
                    Evaluate
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-hidden">
        {!interview && !evaluation ? (
          // Start Interview Screen
          <div className="flex items-center justify-center h-full bg-[#F9F9F6]">
            <div className="text-center max-w-md">
              <h2
                className="text-3xl font-light tracking-tight text-[#1B3B36] mb-4"
                style={{ fontFamily: "'Outfit', sans-serif" }}
              >
                Ready to start the interview?
              </h2>
              <p className="text-[#5C6863] mb-8 leading-relaxed">
                The AI interviewer will conduct a professional interview focusing on hospitality skills, guest handling, and communication.
              </p>
              <button
                onClick={startInterview}
                data-testid="start-interview-button"
                className="px-8 py-4 bg-[#C2785B] text-white rounded-md hover:bg-[#A9654C] transition-colors font-medium"
              >
                Start Interview
              </button>
            </div>
          </div>
        ) : evaluation ? (
          // Evaluation Results Screen
          <div className="h-full overflow-auto p-8 bg-[#F9F9F6]">
            <div className="max-w-3xl mx-auto">
              <div className="bg-white border border-[#E2E0D8] rounded-md p-8 mb-6">
                <h2
                  className="text-3xl font-medium tracking-tight text-[#1B3B36] mb-6"
                  style={{ fontFamily: "'Outfit', sans-serif" }}
                >
                  Interview Evaluation
                </h2>

                {/* Scores Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                  <div className="p-6 bg-[#F2F1E8] rounded-md">
                    <div className="text-sm font-bold uppercase tracking-[0.2em] text-[#8A948F] mb-2" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                      Communication Skills
                    </div>
                    <div
                      className="text-4xl font-medium text-[#1B3B36]"
                      style={{ fontFamily: "'JetBrains Mono', monospace" }}
                      data-testid="score-communication"
                    >
                      {evaluation.communication_skills}/10
                    </div>
                  </div>

                  <div className="p-6 bg-[#F2F1E8] rounded-md">
                    <div className="text-sm font-bold uppercase tracking-[0.2em] text-[#8A948F] mb-2" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                      Confidence
                    </div>
                    <div
                      className="text-4xl font-medium text-[#1B3B36]"
                      style={{ fontFamily: "'JetBrains Mono', monospace" }}
                      data-testid="score-confidence"
                    >
                      {evaluation.confidence}/10
                    </div>
                  </div>

                  <div className="p-6 bg-[#F2F1E8] rounded-md">
                    <div className="text-sm font-bold uppercase tracking-[0.2em] text-[#8A948F] mb-2" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                      Domain Knowledge
                    </div>
                    <div
                      className="text-4xl font-medium text-[#1B3B36]"
                      style={{ fontFamily: "'JetBrains Mono', monospace" }}
                      data-testid="score-domain"
                    >
                      {evaluation.domain_knowledge}/10
                    </div>
                  </div>

                  <div className="p-6 bg-[#F2F1E8] rounded-md">
                    <div className="text-sm font-bold uppercase tracking-[0.2em] text-[#8A948F] mb-2" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                      Overall Fit
                    </div>
                    <div
                      className="text-4xl font-medium text-[#1B3B36]"
                      style={{ fontFamily: "'JetBrains Mono', monospace" }}
                      data-testid="score-overall-fit"
                    >
                      {evaluation.overall_fit}/10
                    </div>
                  </div>
                </div>

                {/* Final Score */}
                <div className="p-8 bg-[#1B3B36] text-white rounded-md mb-6 text-center">
                  <div className="text-sm font-bold uppercase tracking-[0.2em] opacity-70 mb-2" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                    Final Score
                  </div>
                  <div
                    className="text-5xl font-medium mb-4"
                    style={{ fontFamily: "'JetBrains Mono', monospace" }}
                    data-testid="final-score"
                  >
                    {evaluation.final_score.toFixed(1)}/10
                  </div>
                  <div data-testid="selection-status">
                    {evaluation.selection_status === "Selected" && (
                      <span className="px-4 py-2 bg-[#3B6E52] text-white rounded-full text-sm font-semibold uppercase tracking-wide">
                        Selected
                      </span>
                    )}
                    {evaluation.selection_status === "Hold" && (
                      <span className="px-4 py-2 bg-[#B88E35] text-white rounded-full text-sm font-semibold uppercase tracking-wide">
                        Hold
                      </span>
                    )}
                    {evaluation.selection_status === "Rejected" && (
                      <span className="px-4 py-2 bg-[#9E3C3C] text-white rounded-full text-sm font-semibold uppercase tracking-wide">
                        Rejected
                      </span>
                    )}
                  </div>
                </div>

                {/* Feedback */}
                <div>
                  <h3
                    className="text-sm font-bold uppercase tracking-[0.2em] text-[#8A948F] mb-3"
                    style={{ fontFamily: "'JetBrains Mono', monospace" }}
                  >
                    Feedback Summary
                  </h3>
                  <p className="text-[#5C6863] leading-relaxed" data-testid="feedback-summary">
                    {evaluation.feedback_summary}
                  </p>
                </div>

                <div className="mt-8">
                  <button
                    onClick={() => navigate("/candidates")}
                    data-testid="back-to-candidates-from-evaluation"
                    className="w-full px-6 py-3 bg-[#1B3B36] text-white rounded-md hover:bg-[#122824] transition-colors"
                  >
                    Back to Candidates
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          // Chat Interface
          <div className="flex flex-col h-full">
            {/* Messages Area */}
            <div className="flex-1 overflow-auto p-8" data-testid="chat-messages-container">
              <div className="max-w-3xl mx-auto space-y-6">
                {messages.map((message, index) => (
                  <div
                    key={message.id || index}
                    data-testid={`message-${message.role}-${index}`}
                    className={message.role === "assistant" ? "" : "flex justify-end"}
                  >
                    {message.role === "assistant" ? (
                      <div className="space-y-2">
                        <div className="text-xs font-bold uppercase tracking-[0.2em] text-[#8A948F]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                          AI Interviewer
                        </div>
                        <div className="text-[#1B3B36] leading-relaxed">
                          {message.content}
                        </div>
                      </div>
                    ) : (
                      <div className="bg-[#F2F1E8] rounded-md p-4 max-w-[80%]">
                        <div className="text-xs font-bold uppercase tracking-[0.2em] text-[#8A948F] mb-2" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                          You
                        </div>
                        <div className="text-[#1B3B36]">{message.content}</div>
                      </div>
                    )}
                  </div>
                ))}
                {sending && (
                  <div className="flex items-center gap-2 text-[#8A948F]">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="text-sm" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                      AI is typing...
                    </span>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            </div>

            {/* Input Area */}
            <div className="border-t border-[#E2E0D8] bg-white p-6">
              <div className="max-w-3xl mx-auto">
                <div className="flex items-end gap-3">
                  <textarea
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Type your response..."
                    rows="3"
                    data-testid="chat-input-field"
                    className="flex-1 px-4 py-3 border border-[#E2E0D8] rounded-md focus:border-[#1B3B36] focus:ring-1 focus:ring-[#1B3B36] focus:outline-none resize-none"
                  />
                  <button
                    onClick={sendMessage}
                    disabled={!inputMessage.trim() || sending}
                    data-testid="send-message-button"
                    className="px-6 py-3 h-[84px] bg-[#C2785B] text-white rounded-md hover:bg-[#A9654C] disabled:bg-[#E2E0D8] disabled:text-[#8A948F] disabled:cursor-not-allowed transition-colors flex items-center justify-center"
                  >
                    {sending ? (
                      <Loader2 className="w-6 h-6 animate-spin" />
                    ) : (
                      <Send className="w-6 h-6" strokeWidth={1.5} />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Interview;