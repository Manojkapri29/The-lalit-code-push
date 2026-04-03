import { useState } from "react";
import axios from "axios";
import { Upload, FileText, Loader2, CheckCircle2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const UploadCV = () => {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const navigate = useNavigate();

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      const validTypes = ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
      if (validTypes.includes(selectedFile.type)) {
        setFile(selectedFile);
        setUploadSuccess(false);
      } else {
        toast.error("Please select a PDF or DOCX file");
      }
    }
  };

  const handleUpload = async () => {
    if (!file) {
      toast.error("Please select a file first");
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await axios.post(`${API}/candidates/upload`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      
      toast.success(`CV uploaded successfully! Candidate: ${response.data.name}`);
      setUploadSuccess(true);
      setFile(null);
      
      // Reset file input
      document.getElementById("cv-file-input").value = "";
      
      // Navigate to candidates after 2 seconds
      setTimeout(() => {
        navigate("/candidates");
      }, 2000);
    } catch (error) {
      console.error("Upload error:", error);
      toast.error(error.response?.data?.detail || "Failed to upload CV");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <h1
          className="text-4xl sm:text-5xl font-light tracking-tight text-[#1B3B36] mb-2"
          style={{ fontFamily: "'Outfit', sans-serif" }}
        >
          Upload Candidate CV
        </h1>
        <p className="text-base leading-relaxed text-[#5C6863]">
          Upload a CV in PDF or DOCX format for AI-powered parsing and analysis
        </p>
      </div>

      {/* Upload Card */}
      <div className="max-w-2xl">
        <div className="bg-white border border-[#E2E0D8] rounded-md p-8">
          {/* Drag & Drop Area */}
          <div className="border-2 border-dashed border-[#E2E0D8] rounded-md p-12 text-center mb-6 hover:border-[#C2785B] transition-colors">
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 bg-[#F2F1E8] rounded-md flex items-center justify-center mb-4">
                {uploadSuccess ? (
                  <CheckCircle2 className="w-8 h-8 text-[#3B6E52]" strokeWidth={1.5} />
                ) : (
                  <Upload className="w-8 h-8 text-[#C2785B]" strokeWidth={1.5} />
                )}
              </div>
              
              <h3 className="text-xl font-medium text-[#1B3B36] mb-2" style={{ fontFamily: "'Outfit', sans-serif" }}>
                {uploadSuccess ? "Upload Successful!" : "Select CV File"}
              </h3>
              
              <p className="text-sm text-[#8A948F] mb-6">
                Supported formats: PDF, DOCX
              </p>

              <label
                htmlFor="cv-file-input"
                data-testid="select-file-button"
                className="px-6 py-3 bg-[#1B3B36] text-[#F9F9F6] rounded-md hover:bg-[#122824] cursor-pointer inline-block transition-colors"
              >
                Choose File
              </label>
              <input
                id="cv-file-input"
                type="file"
                accept=".pdf,.docx"
                onChange={handleFileChange}
                className="hidden"
                data-testid="file-input"
              />
            </div>
          </div>

          {/* Selected File Info */}
          {file && (
            <div className="flex items-center justify-between p-4 bg-[#F2F1E8] rounded-md mb-6">
              <div className="flex items-center gap-3">
                <FileText className="w-5 h-5 text-[#5C6863]" strokeWidth={1.5} />
                <div>
                  <p className="text-sm font-medium text-[#1B3B36]">{file.name}</p>
                  <p className="text-xs text-[#8A948F]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                    {(file.size / 1024).toFixed(2)} KB
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Upload Button */}
          <button
            onClick={handleUpload}
            disabled={!file || uploading}
            data-testid="upload-cv-button"
            className="w-full px-6 py-4 bg-[#C2785B] text-white rounded-md hover:bg-[#A9654C] disabled:bg-[#E2E0D8] disabled:text-[#8A948F] disabled:cursor-not-allowed transition-colors font-medium flex items-center justify-center gap-2"
          >
            {uploading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Processing CV with AI...
              </>
            ) : (
              "Upload & Process CV"
            )}
          </button>

          {/* Info */}
          <div className="mt-6 p-4 bg-[#FDF7E6] border border-[#B88E35]/20 rounded-md">
            <p className="text-sm text-[#5C6863] leading-relaxed">
              <strong className="text-[#1B3B36]">What happens next:</strong>
              <br />
              Our AI will extract candidate information, generate a summary, and identify role suitability for hospitality positions.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UploadCV;