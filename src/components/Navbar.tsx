import { useState } from 'react';
import { ArrowRight, Compass, LogOut, Menu, User, X } from 'lucide-react';
import type { InternshipStudent } from '../types';

export type AppView = 'landing' | 'portal' | 'verify';

interface NavbarProps {
  currentView: AppView;
  student: InternshipStudent | null;
  onNavigateView: (view: AppView) => void;
  onOpenPortal: () => void;
  onStartFreeInternship: () => void;
  onSignOut: () => void;
  onStartTour?: () => void;
}

export function Navbar({
  currentView,
  student,
  onNavigateView,
  onOpenPortal,
  onStartFreeInternship,
  onSignOut,
  onStartTour,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSectionLink = (hash: string) => {
    setMobileOpen(false);
    if (hash === 'verify') {
      onNavigateView('verify');
      return;
    }
    if (currentView !== 'landing') {
      onNavigateView('landing');
      setTimeout(() => {
        document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
    } else {
      document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#ECE8F0]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-6">
        {/* Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigateView('landing')}
          className="flex items-center gap-3 shrink-0 cursor-pointer text-left"
        >
          <span className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#C2185B] to-[#9A144A] text-white font-display font-extrabold text-sm flex items-center justify-center tracking-tight shadow-xs">
            C
          </span>
          <div>
            <div className="font-display font-extrabold text-[15px] sm:text-[16px] tracking-tight text-[#0D1326] leading-tight whitespace-nowrap">
              CODEX SOLUTIONS
            </div>
            <div className="text-[10px] font-mono tracking-[0.16em] text-[#9A144A] font-semibold leading-none mt-0.5 uppercase">
              AND TECHNOLOGIES
            </div>
          </div>
        </button>

        {/* Clean Single-Line Navigation */}
        <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#475569]">
          <button
            type="button"
            onClick={() => onNavigateView('landing')}
            className={`whitespace-nowrap shrink-0 hover:text-[#9A144A] transition-colors cursor-pointer ${
              currentView === 'landing' ? 'text-[#9A144A] font-semibold' : ''
            }`}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleSectionLink('services')}
            className="whitespace-nowrap shrink-0 hover:text-[#9A144A] transition-colors cursor-pointer"
          >
            Services
          </button>
          <button
            type="button"
            onClick={() => handleSectionLink('industries')}
            className="whitespace-nowrap shrink-0 hover:text-[#9A144A] transition-colors cursor-pointer"
          >
            Industries
          </button>
          <button
            type="button"
            onClick={() => handleSectionLink('academy')}
            className="whitespace-nowrap shrink-0 hover:text-[#9A144A] transition-colors cursor-pointer"
          >
            Academy
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onStartFreeInternship();
            }}
            className="whitespace-nowrap shrink-0 hover:text-[#9A144A] transition-colors cursor-pointer inline-flex items-center gap-1.5"
          >
            <span>Free Internship</span>
            <span className="px-1.5 py-0.5 rounded bg-[#9A144A] text-white text-[10px] font-bold tracking-wide leading-none">
              FREE
            </span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('verify')}
            className={`whitespace-nowrap shrink-0 hover:text-[#9A144A] transition-colors cursor-pointer ${
              currentView === 'verify' ? 'text-[#9A144A] font-semibold' : ''
            }`}
          >
            Verify Certificate
          </button>
        </nav>

        {/* Right CTA */}
        <div className="hidden lg:flex items-center gap-3 shrink-0">
          {onStartTour && (
            <button
              type="button"
              onClick={onStartTour}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#ECE8F0] hover:border-[#9A144A]/40 hover:bg-[#FDF2F6] text-[#475569] hover:text-[#9A144A] text-xs font-semibold transition-colors cursor-pointer"
              title="Take a step-by-step tour of the student portal and internship process"
            >
              <Compass className="w-3.5 h-3.5 text-[#9A144A]" />
              <span>Guided Tour</span>
            </button>
          )}

          {student ? (
            <>
              <button
                type="button"
                data-tour="tour-login-cta"
                onClick={onOpenPortal}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#9A144A] hover:bg-[#C2185B] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
              >
                <User className="w-4 h-4 text-[#F9A8D4]" />
                <span>{student.fullName.split(' ')[0]} · Dashboard</span>
              </button>
              <button
                type="button"
                onClick={onSignOut}
                aria-label="Sign out"
                className="p-2 rounded-xl border border-[#ECE8F0] text-[#475569] hover:text-[#9A144A] hover:bg-[#FDF2F6] cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <button
              type="button"
              data-tour="tour-login-cta"
              onClick={onOpenPortal}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#C2185B] to-[#9A144A] hover:opacity-95 text-white text-sm font-semibold transition-opacity whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              <User className="w-4 h-4" />
              <span>Student Portal</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Mobile Menu Trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle menu"
          className="lg:hidden p-2 rounded-lg border border-[#ECE8F0] text-[#0D1326] cursor-pointer"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#ECE8F0] bg-white px-5 py-4 space-y-3">
          <div className="grid grid-cols-2 gap-2 text-sm font-medium text-[#475569]">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onNavigateView('landing');
              }}
              className="text-left py-2 hover:text-[#9A144A]"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => handleSectionLink('services')}
              className="text-left py-2 hover:text-[#9A144A]"
            >
              Services
            </button>
            <button
              type="button"
              onClick={() => handleSectionLink('industries')}
              className="text-left py-2 hover:text-[#9A144A]"
            >
              Industries
            </button>
            <button
              type="button"
              onClick={() => handleSectionLink('academy')}
              className="text-left py-2 hover:text-[#9A144A]"
            >
              Academy
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onStartFreeInternship();
              }}
              className="text-left py-2 font-semibold text-[#9A144A]"
            >
              Free Internship
            </button>
            <button
              type="button"
              onClick={() => handleSectionLink('verify')}
              className="text-left py-2 hover:text-[#9A144A]"
            >
              Verify Certificate
            </button>
          </div>
          {onStartTour && (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onStartTour();
              }}
              className="w-full py-2.5 px-3 rounded-xl border border-[#ECE8F0] bg-[#FDF7FA] text-[#9A144A] text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Compass className="w-4 h-4 text-[#FB3768]" />
              <span>Start Guided Tour (13 Steps)</span>
            </button>
          )}
          <div className="pt-2 border-t border-[#ECE8F0] flex gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenPortal();
              }}
              className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#C2185B] to-[#9A144A] text-white text-sm font-semibold text-center"
            >
              {student ? 'Open Dashboard' : 'Student Login'}
            </button>
            {student && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onSignOut();
                }}
                className="py-2.5 px-4 rounded-xl border border-[#ECE8F0] text-sm font-semibold text-[#0D1326]"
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
