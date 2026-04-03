import { Outlet, Link, useLocation } from "react-router-dom";
import { LayoutDashboard, Upload, Users, Building2 } from "lucide-react";

const Layout = () => {
  const location = useLocation();

  const isActive = (path) => {
    if (path === "/" && location.pathname === "/") return true;
    if (path !== "/" && location.pathname.startsWith(path)) return true;
    return false;
  };

  const navItems = [
    { path: "/", label: "Dashboard", icon: LayoutDashboard },
    { path: "/upload", label: "Upload CV", icon: Upload },
    { path: "/candidates", label: "Candidates", icon: Users },
  ];

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="w-64 bg-[#F2F1E8] border-r border-[#E2E0D8] flex flex-col">
        {/* Logo */}
        <div className="p-6 border-b border-[#E2E0D8]">
          <div className="flex items-center gap-3">
            <Building2 className="w-8 h-8 text-[#1B3B36]" strokeWidth={1.5} />
            <div>
              <h1 className="text-xl font-medium text-[#1B3B36]" style={{ fontFamily: "'Outfit', sans-serif" }}>
                AI Interview
              </h1>
              <p className="text-xs text-[#8A948F]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                Hospitality Group
              </p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4">
          <ul className="space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);
              return (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    data-testid={`nav-${item.label.toLowerCase().replace(" ", "-")}`}
                    className={`flex items-center gap-3 px-4 py-3 rounded-md transition-colors ${
                      active
                        ? "bg-white text-[#1B3B36] font-medium shadow-sm"
                        : "text-[#5C6863] hover:text-[#1B3B36] hover:bg-white/50"
                    }`}
                  >
                    <Icon className="w-5 h-5" strokeWidth={1.5} />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;