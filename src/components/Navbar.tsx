import { useState } from 'react';
import { ArrowRight, Compass, LogOut, Menu, User, X } from 'lucide-react';
import type { InternshipStudent } from '../types';

export type AppView =
  | 'landing'
  | 'company-profile'
  | 'services'
  | 'service-web'
  | 'service-software'
  | 'service-mobile'
  | 'service-ai-automation'
  | 'internships'
  | 'internship-detail'
  | 'training'
  | 'projects'
  | 'about'
  | 'faq'
  | 'contact'
  | 'privacy-policy'
  | 'terms'
  | 'student-portal'
  | 'student-register'
  | 'student-login'
  | 'portal'
  | 'verify'
  | 'team-verify'
  | 'not-found';

interface NavbarProps {
  currentView: AppView;
  student: InternshipStudent | null;
  onNavigatePath: (path: string) => void;
  onOpenPortal: () => void;
  onStartFreeInternship: () => void;
  onSignOut: () => void;
  onStartTour?: () => void;
}

const NAV_LINKS: Array<{ label: string; path: string; view: AppView }> = [
  { label: 'Home', path: '/', view: 'landing' },
  { label: 'Services', path: '/services', view: 'services' },
  { label: 'Internships', path: '/internships', view: 'internships' },
  { label: 'Training', path: '/training', view: 'training' },
  { label: 'Projects', path: '/projects', view: 'projects' },
  { label: 'About', path: '/about', view: 'about' },
  { label: 'Verify', path: '/verify-certificate', view: 'verify' },
  { label: 'Contact', path: '/contact', view: 'contact' },
];

export function Navbar({
  currentView,
  student,
  onNavigatePath,
  onOpenPortal,
  onStartFreeInternship,
  onSignOut,
  onStartTour,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleAnchorNav = (
    e: React.MouseEvent<HTMLAnchorElement>,
    path: string
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    setMobileOpen(false);
    onNavigatePath(path);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#DCE7F2]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => handleAnchorNav(e, '/')}
          className="flex items-center gap-3 shrink-0 cursor-pointer text-left"
        >
          <span className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#1D6FA5] to-[#0F4C81] text-white font-display font-extrabold text-sm flex items-center justify-center tracking-tight shadow-xs">
            C
          </span>
          <div>
            <div className="font-display font-extrabold text-[15px] sm:text-[16px] tracking-tight text-[#0D1326] leading-tight whitespace-nowrap">
              CODEX SOLUTIONS
            </div>
            <div className="text-[10px] font-mono tracking-[0.16em] text-[#0F4C81] font-semibold leading-none mt-0.5 uppercase">
              AND TECHNOLOGIES
            </div>
          </div>
        </a>

        {/* Clean Single-Line Semantic Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden xl:flex items-center gap-4 text-[13px] font-medium text-[#475569]"
        >
          {NAV_LINKS.map((link) => {
            const isActive =
              currentView === link.view ||
              (link.view === 'services' && currentView.startsWith('service-')) ||
              (link.view === 'internships' && currentView === 'internship-detail') ||
              (link.view === 'about' && currentView === 'company-profile');
            return (
              <a
                key={link.path}
                href={link.path}
                onClick={(e) => handleAnchorNav(e, link.path)}
                className={`whitespace-nowrap shrink-0 hover:text-[#0F4C81] transition-colors ${
                  isActive ? 'text-[#0F4C81] font-semibold' : ''
                }`}
              >
                {link.label}
              </a>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onStartFreeInternship();
            }}
            className="whitespace-nowrap shrink-0 hover:text-[#0F4C81] transition-colors cursor-pointer inline-flex items-center gap-1.5"
          >
            <span>Register</span>
            <span className="px-1.5 py-0.5 rounded bg-[#0F4C81] text-white text-[10px] font-bold tracking-wide leading-none">
              FREE
            </span>
          </button>
        </nav>

        {/* Right CTA */}
        <div className="hidden xl:flex items-center gap-2.5 shrink-0">
          {onStartTour && (
            <button
              type="button"
              onClick={onStartTour}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#DCE7F2] hover:border-[#0F4C81]/40 hover:bg-[#EAF4FC] text-[#475569] hover:text-[#0F4C81] text-xs font-semibold transition-colors cursor-pointer"
              title="Take a step-by-step tour of the student portal and internship process"
            >
              <Compass className="w-3.5 h-3.5 text-[#0F4C81]" />
              <span>Guided Tour</span>
            </button>
          )}

          {student ? (
            <>
              <button
                type="button"
                data-tour="tour-login-cta"
                onClick={onOpenPortal}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0F4C81] hover:bg-[#1D6FA5] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
              >
                <User className="w-4 h-4 text-[#BAE6FD]" />
                <span>{student.fullName.split(' ')[0]} · Dashboard</span>
              </button>
              <button
                type="button"
                onClick={onSignOut}
                aria-label="Sign out"
                className="p-2 rounded-xl border border-[#DCE7F2] text-[#475569] hover:text-[#0F4C81] hover:bg-[#EAF4FC] cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <button
              type="button"
              data-tour="tour-login-cta"
              onClick={onOpenPortal}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#1D6FA5] to-[#0F4C81] hover:opacity-95 text-white text-sm font-semibold transition-opacity whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              <User className="w-4 h-4" />
              <span>Student Portal</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Mobile / Tablet Menu Trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle menu"
          aria-expanded={mobileOpen}
          className="xl:hidden p-2 rounded-lg border border-[#DCE7F2] text-[#0D1326] cursor-pointer"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="xl:hidden border-t border-[#DCE7F2] bg-white px-5 py-4 space-y-3">
          <nav
            aria-label="Mobile navigation"
            className="grid grid-cols-2 gap-2 text-sm font-medium text-[#475569]"
          >
            {NAV_LINKS.map((link) => {
              const isActive =
                currentView === link.view ||
                (link.view === 'services' && currentView.startsWith('service-')) ||
                (link.view === 'internships' && currentView === 'internship-detail') ||
                (link.view === 'about' && currentView === 'company-profile');
              return (
                <a
                  key={link.path}
                  href={link.path}
                  onClick={(e) => handleAnchorNav(e, link.path)}
                  className={`text-left py-2 hover:text-[#0F4C81] ${
                    isActive ? 'text-[#0F4C81] font-semibold' : ''
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
            <a
              href="/company-profile"
              onClick={(e) => handleAnchorNav(e, '/company-profile')}
              className={`text-left py-2 hover:text-[#0F4C81] ${
                currentView === 'company-profile' ? 'text-[#0F4C81] font-semibold' : ''
              }`}
            >
              Company Profile
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onStartFreeInternship();
              }}
              className="text-left py-2 font-semibold text-[#0F4C81] cursor-pointer"
            >
              Free Internship
            </button>
          </nav>
          {onStartTour && (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onStartTour();
              }}
              className="w-full py-2.5 px-3 rounded-xl border border-[#DCE7F2] bg-[#F4F9FD] text-[#0F4C81] text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Compass className="w-4 h-4 text-[#38BDF8]" />
              <span>Start Guided Tour (13 Steps)</span>
            </button>
          )}
          <div className="pt-2 border-t border-[#DCE7F2] flex gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenPortal();
              }}
              className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#1D6FA5] to-[#0F4C81] text-white text-sm font-semibold text-center cursor-pointer"
            >
              {student ? 'Open Dashboard' : 'Student Portal'}
            </button>
            {student && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onSignOut();
                }}
                className="py-2.5 px-4 rounded-xl border border-[#DCE7F2] text-sm font-semibold text-[#0D1326] cursor-pointer"
              >
                Sign Out
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
