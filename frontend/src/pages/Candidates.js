import { useEffect, useState } from "react";
import axios from "axios";
import { Download, Search, Eye, MessageSquare } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Candidates = () => {
  const [candidates, setCandidates] = useState([]);
  const [filteredCandidates, setFilteredCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCandidate, setSelectedCandidate] = useState(null);

  useEffect(() => {
    fetchCandidates();
  }, []);

  useEffect(() => {
    filterCandidates();
  }, [selectedStatus, searchTerm, candidates]);

  const fetchCandidates = async () => {
    try {
      const response = await axios.get(`${API}/candidates`);
      setCandidates(response.data);
      setFilteredCandidates(response.data);
    } catch (error) {
      console.error("Error fetching candidates:", error);
      toast.error("Failed to fetch candidates");
    } finally {
      setLoading(false);
    }
  };

  const filterCandidates = () => {
    let filtered = candidates;

    if (selectedStatus !== "all") {
      filtered = filtered.filter((c) => c.status === selectedStatus);
    }

    if (searchTerm) {
      filtered = filtered.filter(
        (c) =>
          c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          c.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
          c.role_suitability.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredCandidates(filtered);
  };

  const handleExport = async () => {
    try {
      const response = await axios.get(`${API}/export/candidates`, {
        responseType: "blob",
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "candidates.xlsx");
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      toast.success("Candidates exported successfully");
    } catch (error) {
      console.error("Export error:", error);
      toast.error("Failed to export candidates");
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      selected: "bg-[#E8F3ED] text-[#3B6E52]",
      rejected: "bg-[#FAEDED] text-[#9E3C3C]",
      hold: "bg-[#E2E0D8] text-[#5C6863]",
      pending: "bg-[#FDF7E6] text-[#B88E35]",
    };
    return (
      <span
        className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide ${
          styles[status] || styles.pending
        }`}
      >
        {status}
      </span>
    );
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
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1
              className="text-4xl sm:text-5xl font-light tracking-tight text-[#1B3B36] mb-2"
              style={{ fontFamily: "'Outfit', sans-serif" }}
            >
              Candidates
            </h1>
            <p className="text-base leading-relaxed text-[#5C6863]">
              {filteredCandidates.length} candidate{filteredCandidates.length !== 1 ? "s" : ""} found
            </p>
          </div>
          <button
            onClick={handleExport}
            data-testid="export-candidates-button"
            className="px-6 py-3 bg-[#1B3B36] text-[#F9F9F6] rounded-md hover:bg-[#122824] transition-colors flex items-center gap-2"
          >
            <Download className="w-5 h-5" strokeWidth={1.5} />
            Export to Excel
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#E2E0D8] rounded-md p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#8A948F]" strokeWidth={1.5} />
            <input
              type="text"
              placeholder="Search by name, email, or role..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              data-testid="search-candidates-input"
              className="w-full pl-10 pr-4 py-3 border border-[#E2E0D8] rounded-md focus:border-[#1B3B36] focus:ring-1 focus:ring-[#1B3B36] focus:outline-none"
            />
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              data-testid="status-filter-select"
              className="w-full px-4 py-3 border border-[#E2E0D8] rounded-md focus:border-[#1B3B36] focus:ring-1 focus:ring-[#1B3B36] focus:outline-none bg-white"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="selected">Selected</option>
              <option value="hold">Hold</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>
      </div>

      {/* Candidates Table */}
      <div className="bg-white border border-[#E2E0D8] rounded-md overflow-hidden">
        {filteredCandidates.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-[#8A948F]">No candidates found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-[#F2F1E8]">
                <tr>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-[#1B3B36]">Name</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-[#1B3B36]">Email</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-[#1B3B36]">Phone</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-[#1B3B36]">Role</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-[#1B3B36]">Status</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-[#1B3B36]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCandidates.map((candidate) => (
                  <tr
                    key={candidate.id}
                    data-testid={`candidate-row-${candidate.id}`}
                    className="border-b border-[#E2E0D8] hover:bg-[#F2F1E8] transition-colors"
                  >
                    <td className="py-4 px-4 text-[#1B3B36] font-medium">{candidate.name}</td>
                    <td className="py-4 px-4 text-[#5C6863]">{candidate.email}</td>
                    <td className="py-4 px-4 text-[#5C6863]">{candidate.phone}</td>
                    <td className="py-4 px-4 text-[#5C6863]">{candidate.role_suitability}</td>
                    <td className="py-4 px-4">{getStatusBadge(candidate.status)}</td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => setSelectedCandidate(candidate)}
                          data-testid={`view-details-${candidate.id}`}
                          className="text-[#1B3B36] hover:text-[#C2785B] transition-colors"
                          title="View Details"
                        >
                          <Eye className="w-5 h-5" strokeWidth={1.5} />
                        </button>
                        <Link
                          to={`/interview/${candidate.id}`}
                          data-testid={`start-interview-${candidate.id}`}
                          className="text-[#C2785B] hover:text-[#A9654C] transition-colors"
                          title="Start Interview"
                        >
                          <MessageSquare className="w-5 h-5" strokeWidth={1.5} />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Candidate Details Modal */}
      {selectedCandidate && (
        <div
          className="fixed inset-0 bg-[#1B3B36]/20 backdrop-blur-sm flex items-center justify-center p-4 z-50"
          onClick={() => setSelectedCandidate(null)}
        >
          <div
            className="bg-white rounded-md max-w-2xl w-full max-h-[80vh] overflow-auto shadow-lg"
            onClick={(e) => e.stopPropagation()}
            data-testid="candidate-details-modal"
          >
            <div className="p-8">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <h2
                    className="text-2xl sm:text-3xl font-medium tracking-tight text-[#1B3B36] mb-2"
                    style={{ fontFamily: "'Outfit', sans-serif" }}
                  >
                    {selectedCandidate.name}
                  </h2>
                  <div className="flex items-center gap-3">
                    {getStatusBadge(selectedCandidate.status)}
                  </div>
                </div>
                <button
                  onClick={() => setSelectedCandidate(null)}
                  data-testid="close-modal-button"
                  className="text-[#8A948F] hover:text-[#1B3B36] transition-colors"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-6">
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-[#8A948F] mb-2" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                    Contact Information
                  </h3>
                  <p className="text-[#5C6863]">Email: {selectedCandidate.email}</p>
                  <p className="text-[#5C6863]">Phone: {selectedCandidate.phone}</p>
                </div>

                <div>
                  <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-[#8A948F] mb-2" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                    Role Suitability
                  </h3>
                  <p className="text-[#1B3B36] font-medium">{selectedCandidate.role_suitability}</p>
                </div>

                <div>
                  <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-[#8A948F] mb-2" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                    Skills
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedCandidate.skills.map((skill, index) => (
                      <span
                        key={index}
                        className="px-3 py-1 bg-[#F2F1E8] text-[#1B3B36] rounded-md text-sm"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-[#8A948F] mb-2" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                    Experience
                  </h3>
                  <p className="text-[#5C6863] leading-relaxed">{selectedCandidate.experience}</p>
                </div>

                <div>
                  <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-[#8A948F] mb-2" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                    Education
                  </h3>
                  <p className="text-[#5C6863] leading-relaxed">{selectedCandidate.education}</p>
                </div>

                <div>
                  <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-[#8A948F] mb-2" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                    AI Summary
                  </h3>
                  <p className="text-[#5C6863] leading-relaxed">{selectedCandidate.ai_summary}</p>
                </div>

                <div className="pt-4">
                  <Link
                    to={`/interview/${selectedCandidate.id}`}
                    data-testid="start-interview-from-modal"
                    className="w-full px-6 py-3 bg-[#C2785B] text-white rounded-md hover:bg-[#A9654C] transition-colors inline-block text-center"
                  >
                    Start Interview
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Candidates;