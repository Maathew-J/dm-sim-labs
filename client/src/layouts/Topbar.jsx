import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Menu,
  Bell,
  Search,
  Play,
  LogOut,
  ChevronDown,
  Wallet,
  Sparkles,
  UserCircle,
  Shield,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useSimState } from '../hooks/useSimState';
import { useToast } from '../hooks/useToast';
import { NotificationPanel } from '../components/notifications/NotificationPanel';
import { formatCurrency } from '../utils/formatters';

export function Topbar({ onOpenMobile }) {
  const { user, logout, switchRole } = useAuth();
  const { wallet, walletBalance, transactions, notifications, runSimulationStep, simulationRunning, dataLoading } = useSimState();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const notifRef = useRef(null);
  const userRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (userRef.current && !userRef.current.contains(e.target)) setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const hasWalletData = wallet.totalFundsAdded > 0 || transactions.length > 0;

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    if (user?.role === 'student') {
      navigate(`/student/campaigns?q=${encodeURIComponent(searchQuery.trim())}`);
    } else if (user?.role === 'teacher') {
      navigate(`/teacher/students?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      navigate(`/admin/students?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleSwitchWorkspace = (targetRole) => {
    switchRole(targetRole);
    setUserMenuOpen(false);
    addToast(`Switched workspace to ${targetRole.toUpperCase()} view.`, 'info');
    navigate(`/${targetRole}`);
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 backdrop-blur px-4 sm:px-6">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <button
          type="button"
          onClick={onOpenMobile}
          className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <form onSubmit={handleSearchSubmit} className="relative max-w-md w-full hidden sm:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              user?.role === 'student'
                ? 'Search campaigns, keywords, or tools...'
                : 'Search students, cohorts, or logs...'
            }
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-4 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </form>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {user?.role === 'student' && (
          <>
            <button
              type="button"
              onClick={runSimulationStep}
              disabled={simulationRunning || dataLoading}
              className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 transition-colors cursor-pointer"
              title="Run simulation cycle"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              {dataLoading ? 'Loading…' : simulationRunning ? 'Running…' : 'Run Sim Tick'}
            </button>

            <button
              type="button"
              onClick={() => navigate('/student/billing/wallet')}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              title="Virtual Wallet Balance"
            >
              <Wallet className="h-3.5 w-3.5 text-emerald-600" />
              <span>{hasWalletData ? formatCurrency(walletBalance) : '—'}</span>
              <span className="text-[10px] font-medium text-slate-400">INR</span>
            </button>
          </>
        )}

        {user?.role === 'teacher' && (
          <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            <Shield className="h-3.5 w-3.5" />
            Read-Only Educator View
          </span>
        )}

        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            className="relative rounded-xl p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
            aria-label="Open notifications"
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2">
              <NotificationPanel onClose={() => setNotifOpen(false)} />
            </div>
          )}
        </div>

        <div className="relative" ref={userRef}>
          <button
            type="button"
            onClick={() => setUserMenuOpen((prev) => !prev)}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white pl-2 pr-2.5 py-1.5 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-white">
              {user?.avatarInitials || 'DM'}
            </div>
            <div className="hidden md:block text-left leading-tight">
              <p className="text-xs font-semibold text-slate-900">{user?.name}</p>
              <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
                {user?.role}
              </p>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          </button>

          {userMenuOpen && (
            <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl z-50">
              <div className="px-3 py-2 border-b border-slate-100">
                <p className="text-xs font-semibold text-slate-900">{user?.name}</p>
                <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
                <p className="mt-1 text-[10px] font-mono text-slate-400">{user?.accountId}</p>
              </div>

              <div className="py-1.5 border-b border-slate-100">
                <p className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Switch Workspace
                </p>
                <button
                  type="button"
                  onClick={() => handleSwitchWorkspace('student')}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Student Workspace
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchWorkspace('teacher')}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
                >
                  <UserCircle className="h-3.5 w-3.5" />
                  Teacher Workspace
                </button>
              </div>

              {user?.role === 'student' && (
                <button
                  type="button"
                  onClick={() => {
                    setUserMenuOpen(false);
                    navigate('/student/settings/account');
                  }}
                  className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <UserCircle className="h-3.5 w-3.5" />
                  Account Settings
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
