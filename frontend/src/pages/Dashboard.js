import { useEffect, useState } from "react";
import axios from "axios";
import { TrendingUp, Users, UserCheck, UserX, Clock, MessageSquare } from "lucide-react";
import { Link } from "react-router-dom";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [recentCandidates, setRecentCandidates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [statsRes, candidatesRes] = await Promise.all([
        axios.get(`${API}/stats`),
        axios.get(`${API}/candidates`),
      ]);
      setStats(statsRes.data);
      setRecentCandidates(candidatesRes.data.slice(0, 5));
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      label: "Total Candidates",
      value: stats?.total_candidates || 0,
      icon: Users,
      color: "#1B3B36",
      bg: "#E8F3ED",
    },
    {
      label: "Selected",
      value: stats?.selected || 0,
      icon: UserCheck,
      color: "#3B6E52",
      bg: "#E8F3ED",
    },
    {
      label: "On Hold",
      value: stats?.hold || 0,
      icon: Clock,
      color: "#5C6863",
      bg: "#E2E0D8",
    },
    {
      label: "Rejected",
      value: stats?.rejected || 0,
      icon: UserX,
      color: "#9E3C3C",
      bg: "#FAEDED",
    },
    {
      label: "Interviews Conducted",
      value: stats?.total_interviews || 0,
      icon: MessageSquare,
      color: "#C2785B",
      bg: "#FDF7E6",
    },
  ];

  const getStatusBadge = (status) => {
    const styles = {
      selected: "bg-[#E8F3ED] text-[#3B6E52]",
      rejected: "bg-[#FAEDED] text-[#9E3C3C]",
      hold: "bg-[#E2E0D8] text-[#5C6863]",
      pending: "bg-[#FDF7E6] text-[#B88E35]",
    };
    return (
      <span
        className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide ${styles[status] || styles.pending}`}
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
        <h1
          className="text-4xl sm:text-5xl font-light tracking-tight text-[#1B3B36] mb-2"
          style={{ fontFamily: "'Outfit', sans-serif" }}
        >
          Dashboard
        </h1>
        <p className="text-base leading-relaxed text-[#5C6863]">
          Overview of your recruitment process
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6 mb-8">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div
              key={index}
              data-testid={`stat-${stat.label.toLowerCase().replace(" ", "-")}`}
              className="bg-white border border-[#E2E0D8] rounded-md p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <div
                  className="w-12 h-12 rounded-md flex items-center justify-center"
                  style={{ backgroundColor: stat.bg }}
                >
                  <Icon className="w-6 h-6" style={{ color: stat.color }} strokeWidth={1.5} />
                </div>
              </div>
              <div
                className="text-3xl font-medium tracking-tight text-[#1B3B36] mb-1"
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
              >
                {stat.value}
              </div>
              <div className="text-xs uppercase tracking-[0.2em] text-[#8A948F]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                {stat.label}
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Candidates */}
      <div className="bg-white border border-[#E2E0D8] rounded-md p-8">
        <h2
          className="text-2xl sm:text-3xl font-medium tracking-tight text-[#1B3B36] mb-6"
          style={{ fontFamily: "'Outfit', sans-serif" }}
        >
          Recent Candidates
        </h2>
        
        {recentCandidates.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-[#8A948F] mb-4">No candidates yet</p>
            <Link
              to="/upload"
              data-testid="upload-first-cv-button"
              className="inline-block px-6 py-3 bg-[#C2785B] text-white rounded-md hover:bg-[#A9654C] transition-colors"
            >
              Upload First CV
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#E2E0D8]">
                  <th className="text-left py-4 px-4 text-sm font-semibold text-[#1B3B36]">Name</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-[#1B3B36]">Email</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-[#1B3B36]">Role</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-[#1B3B36]">Status</th>
                  <th className="text-left py-4 px-4 text-sm font-semibold text-[#1B3B36]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {recentCandidates.map((candidate) => (
                  <tr
                    key={candidate.id}
                    data-testid={`candidate-row-${candidate.id}`}
                    className="border-b border-[#E2E0D8] hover:bg-[#F2F1E8] transition-colors"
                  >
                    <td className="py-4 px-4 text-[#1B3B36]">{candidate.name}</td>
                    <td className="py-4 px-4 text-[#5C6863]">{candidate.email}</td>
                    <td className="py-4 px-4 text-[#5C6863]">{candidate.role_suitability}</td>
                    <td className="py-4 px-4">{getStatusBadge(candidate.status)}</td>
                    <td className="py-4 px-4">
                      <Link
                        to={`/candidates`}
                        data-testid={`view-candidate-${candidate.id}`}
                        className="text-[#C2785B] hover:text-[#A9654C] text-sm font-medium transition-colors"
                      >
                        View Details
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;