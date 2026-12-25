import React, { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { ChevronDown, ChevronRight, X } from 'lucide-react';
import { BrandLogo } from '../components/ui/BrandLogo';

export function Sidebar({ navItems, role, mobileOpen, onCloseMobile }) {
  const location = useLocation();
  const [openGroups, setOpenGroups] = useState({});

  useEffect(() => {
    const activeParent = navItems.find(
      (item) =>
        item.children && item.children.some((child) => location.pathname === child.path)
    );
    if (activeParent) {
      setOpenGroups((prev) => ({ ...prev, [activeParent.id]: true }));
    } else if (role === 'student' && Object.keys(openGroups).length === 0) {
      setOpenGroups({ campaigns: true, learning: true });
    }
  }, [location.pathname, navItems, role]);

  const toggleGroup = (id) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const roleLabel =
    role === 'admin'
      ? 'Super Admin Console'
      : role === 'teacher'
      ? 'Educator Workspace'
      : 'Student Lab';

  const content = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200 w-72">
      <div className="flex h-16 items-center justify-between border-b border-slate-100 px-4">
        <BrandLogo subtitle={roleLabel} />
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          if (!item.children) {
            return (
              <NavLink
                key={item.id}
                to={item.path}
                end={item.path === '/student' || item.path === '/teacher' || item.path === '/admin'}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-50 text-blue-700 font-semibold'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          }

          const isOpen = !!openGroups[item.id];
          const hasActiveChild = item.children.some((c) => location.pathname === c.path);

          return (
            <div key={item.id} className="space-y-0.5">
              <button
                type="button"
                onClick={() => toggleGroup(item.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                  hasActiveChild
                    ? 'bg-slate-100 text-slate-900 font-semibold'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className={`h-4 w-4 shrink-0 ${hasActiveChild ? 'text-blue-600' : ''}`} />
                  <span className="truncate">{item.label}</span>
                </span>
                {isOpen ? (
                  <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                ) : (
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                )}
              </button>

              {isOpen && (
                <div className="ml-4 pl-3 border-l border-slate-200 space-y-0.5 py-1">
                  {item.children.map((child) => (
                    <NavLink
                      key={child.path}
                      to={child.path}
                      onClick={onCloseMobile}
                      className={({ isActive }) =>
                        `block rounded-lg px-3 py-1.5 text-xs font-medium transition-colors truncate ${
                          isActive
                            ? 'bg-blue-600 text-white shadow-2xs'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        }`
                      }
                    >
                      {child.label}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="border-t border-slate-100 p-3.5 bg-slate-50/70">
        <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-700">
              Sandbox Mode
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Online
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-600 leading-relaxed">
            Educational ad simulation. Virtual credits only — no real ad spend.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0 h-screen sticky top-0">{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
