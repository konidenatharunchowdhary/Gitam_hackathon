import { Shield, Activity, FolderGit2, AlertTriangle, BarChart3, Database } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function DashSidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/dashboard/feed', icon: Activity, label: 'Live Feed' },
    { to: '/dashboard/projects', icon: FolderGit2, label: 'Projects & Policies' },
    { to: '/dashboard/escalations', icon: AlertTriangle, label: 'Escalations' },
    { to: '/dashboard/analytics', icon: BarChart3, label: 'Analytics' },
    { to: '/dashboard/audit', icon: Database, label: 'Audit Log' },
  ];

  return (
    <aside className="fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-white border-r border-gray-200">
      {/* Brand */}
      <div className="flex h-16 shrink-0 items-center px-6 border-b border-gray-200">
        <Shield className="h-6 w-6 text-blue-600 mr-2" />
        <span className="text-lg font-bold text-gray-900 tracking-tight">warz connect</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-gray-700 hover:bg-gray-100'
              }`
            }
          >
            <item.icon className="h-5 w-5 shrink-0" />
            {item.label}
          </NavLink>
        ))}
      </nav>

      {/* User / Org Footer */}
      <div className="border-t border-gray-200 p-4">
        <div className="flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-gray-900 truncate max-w-[150px]">
              {user?.orgName || 'Organization'}
            </span>
            <span className="text-xs text-gray-500 truncate max-w-[150px]">
              {user?.email}
            </span>
          </div>
          <button
            onClick={handleLogout}
            className="text-xs text-gray-500 hover:text-gray-900 underline"
          >
            Logout
          </button>
        </div>
      </div>
    </aside>
  );
}
