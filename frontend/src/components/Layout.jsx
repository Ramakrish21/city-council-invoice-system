import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Upload,
  FileCheck,
  CopyX,
  History,
  Building2,
} from 'lucide-react';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/upload', label: 'Upload Invoice', icon: Upload },
  { to: '/review', label: 'Review Queue', icon: FileCheck },
  { to: '/duplicates', label: 'Duplicates', icon: CopyX },
  { to: '/history', label: 'Audit History', icon: History },
];

export default function Layout() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Sidebar */}
      <aside className="w-64 bg-[#0f2544] text-white flex flex-col shrink-0">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-white/10">
          <Building2 className="w-7 h-7 text-sky-300 shrink-0" />
          <div>
            <div className="font-bold text-sm tracking-wide">CITY COUNCIL</div>
            <div className="text-[11px] text-slate-300">Accounts Payable AI</div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-white/15 text-white'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10 text-xs text-slate-400">
          Invoice Verification System v1.0
        </div>
      </aside>

      {/* Main Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between">
          <h1 className="text-base font-semibold text-[#0f2544]">
            Invoice Processing & Verification Portal
          </h1>
          <button
            onClick={() => navigate('/upload')}
            className="inline-flex items-center gap-2 bg-[#0f2544] hover:bg-[#1a3a66] text-white text-sm font-medium px-4 py-2 rounded-lg cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            Upload Invoice
          </button>
        </header>

        <main className="flex-1 p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}