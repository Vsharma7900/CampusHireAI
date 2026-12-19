import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  GraduationCap,
  LogOut,
  Menu,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

function navLinkClass({ isActive }) {
  return `rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive
      ? 'bg-brand-50 text-brand-700'
      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
  }`;
}

/**
 * Responsive navigation bar adapting dynamically to Guest, Student, and Admin roles,
 * plus a Day 2 Dev Role-Switcher badge for rapid frontend testing.
 */
export function Navbar() {
  const { user, loginAsDemoRole, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleRoleSwitch = (nextRole) => {
    setMobileOpen(false);
    if (nextRole === 'guest') {
      logout();
      navigate('/');
      return;
    }
    loginAsDemoRole(nextRole);
    navigate(nextRole === 'admin' ? '/admin' : '/student');
  };

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate('/login');
  };

  const activeRole = user?.role || 'guest';

  const navLinks = [
    { to: '/', label: 'Home', end: true, visible: true },
    { to: '/jobs', label: 'Jobs', end: true, visible: true },
    {
      to: '/resume-scanner',
      label: 'Resume Scanner',
      end: true,
      visible: Boolean(user),
    },
    {
      to: '/mock-interview',
      label: 'Mock Interview',
      end: true,
      visible: Boolean(user),
    },
    {
      to: '/student',
      label: 'Student Dashboard',
      end: true,
      visible: activeRole === 'student',
    },
    {
      to: '/admin',
      label: 'Admin Console',
      end: true,
      visible: activeRole === 'admin',
    },
    {
      to: '/login',
      label: 'Login',
      end: true,
      visible: activeRole === 'guest',
    },
    {
      to: '/register',
      label: 'Register',
      end: true,
      visible: activeRole === 'guest',
    },
  ].filter((item) => item.visible);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8"
      >
        <div className="flex items-center gap-6">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              CampusHire <span className="text-brand-600">AI</span>
            </span>
          </Link>

          <div className="hidden items-center gap-1 md:flex">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={navLinkClass}
              >
                {link.label}
              </NavLink>
            ))}
          </div>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {/* Day 2 Dev Role-Switcher Badge */}
          <div
            className="flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1"
            title="Day 2 Dev Role-Switcher for testing RBAC views before Day 3 backend wiring"
          >
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
              Dev Role
            </span>
            <div className="flex items-center gap-1" role="group" aria-label="Switch demo role">
              {['guest', 'student', 'admin'].map((roleKey) => (
                <button
                  key={roleKey}
                  type="button"
                  onClick={() => handleRoleSwitch(roleKey)}
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize transition ${
                    activeRole === roleKey
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'text-amber-900 hover:bg-amber-200/70'
                  }`}
                >
                  {roleKey}
                </button>
              ))}
            </div>
          </div>

          {user ? (
            <div className="flex items-center gap-2.5 border-l border-slate-200 pl-3">
              <div className="flex items-center gap-2 text-right">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                  {user.role === 'admin' ? (
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <GraduationCap className="h-4 w-4" aria-hidden="true" />
                  )}
                </span>
                <div className="leading-tight">
                  <p className="text-xs font-semibold text-slate-900">
                    {user.name}
                  </p>
                  <p className="text-[11px] capitalize text-slate-500">
                    {user.role}
                    {user.isDemo ? ' (Demo)' : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Logout
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
            >
              <Briefcase className="h-4 w-4" aria-hidden="true" />
              Get Started
            </Link>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-menu"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="inline-flex items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 md:hidden"
        >
          {mobileOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </nav>

      {mobileOpen ? (
        <div
          id="mobile-nav-menu"
          className="border-t border-slate-200 bg-white px-4 py-4 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                onClick={() => setMobileOpen(false)}
                className={navLinkClass}
              >
                {link.label}
              </NavLink>
            ))}
          </div>

          <div className="mt-4 border-t border-slate-100 pt-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
              Dev Role-Switcher (Day 2)
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {['guest', 'student', 'admin'].map((roleKey) => (
                <button
                  key={roleKey}
                  type="button"
                  onClick={() => handleRoleSwitch(roleKey)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
                    activeRole === roleKey
                      ? 'bg-amber-600 text-white'
                      : 'border border-amber-200 bg-amber-50 text-amber-900'
                  }`}
                >
                  {roleKey}
                </button>
              ))}
            </div>
          </div>

          {user ? (
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
              <div>
                <p className="text-sm font-semibold text-slate-900">{user.name}</p>
                <p className="text-xs capitalize text-slate-500">{user.role}</p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Logout
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </header>
  );
}

export default Navbar;
