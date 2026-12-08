import { useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  Building2,
  CheckCircle2,
  Compass,
  ExternalLink,
  FileText,
  Info,
  Loader2,
  MapPin,
  MessageSquare,
  Search,
} from 'lucide-react';
import { fetchActivePlacementOpportunities } from '../../portalApi';
import type { InternshipStudent, PlacementOpportunity } from '../../types';

interface PlacementSectionProps {
  student: InternshipStudent;
}

const RESUME_CHECKLIST = [
  'Keep your resume to 1 clean ATS-friendly page with consistent spacing and clear section headings.',
  'Quantify your Codex Solutions internship tasks with real links (GitHub repository, live demo, or case study).',
  'Lead each project bullet with an action verb, technology stack, and concrete problem solved.',
  'Include your verified Codex Solutions Certificate ID and Offer Letter dates once issued.',
  'Match keywords from target role descriptions honestly to the skills you actually practiced.',
];

const INTERVIEW_MODULES = [
  {
    title: 'Project Walkthrough Mastery',
    description:
      'Practice explaining architecture decisions, trade-offs, bugs you debugged, and testing strategies for your 5 internship tasks in 3–5 minutes.',
  },
  {
    title: 'Core Fundamentals & Problem Solving',
    description:
      'Review domain fundamentals, data structures, debugging habits, version control (Git), and clean code principles relevant to your track.',
  },
  {
    title: 'Behavioral & STAR Responses',
    description:
      'Prepare concise Situation–Task–Action–Result stories covering deadlines, independent learning, feedback incorporation, and team collaboration.',
  },
  {
    title: 'Portfolio & GitHub Hygiene',
    description:
      'Add clear README documentation, screenshots, setup steps, and clean commit history to every project repository you share with recruiters.',
  },
];

const TYPE_LABELS: Record<PlacementOpportunity['opportunityType'], string> = {
  internship: 'Internship',
  full_time: 'Full-Time',
  part_time: 'Part-Time',
  freelance: 'Freelance',
  apprenticeship: 'Apprenticeship',
};

function safeApplyUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9][a-z0-9.-]+\.[a-z]{2,}(\/\S*)?$/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return null;
}

export function PlacementSection({ student }: PlacementSectionProps) {
  const [opportunities, setOpportunities] = useState<PlacementOpportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchActivePlacementOpportunities()
      .then((list) => {
        if (active) setOpportunities(list);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredOpportunities = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return opportunities;
    return opportunities.filter(
      (o) =>
        o.title.toLowerCase().includes(q) ||
        o.company.toLowerCase().includes(q) ||
        o.domain.toLowerCase().includes(q) ||
        o.location.toLowerCase().includes(q)
    );
  }, [opportunities, search]);

  return (
    <div className="space-y-6" data-tour="tour-portal-placement">
      {/* Honest Disclaimer Banner */}
      <div className="rounded-2xl border border-[#CBD5E1] bg-white p-5 flex items-start gap-3.5">
        <Info className="w-5 h-5 text-[#0B1F44] shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm text-[#334155] leading-relaxed">
          <strong className="text-[#0D1326]">Career Readiness &amp; Transparency Notice: </strong>
          Codex Solutions and Technologies provides structured resume guidance, interview preparation resources, and curated opportunity listings to support your job search. We do not guarantee job placement or specific salary packages; hiring outcomes depend on each candidate&apos;s skills, portfolio, and employer assessments.
        </div>
      </div>

      {/* Career Guidance Grid: Resume + Interview Prep */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#ECE8F0] rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#FDF2F6] text-[#9A144A] flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-[#0D1326]">
                Resume Preparation Checklist
              </h2>
              <p className="text-xs text-[#64748B]">
                Tailored for {student.internshipDomain} candidates
              </p>
            </div>
          </div>

          <ul className="space-y-2.5">
            {RESUME_CHECKLIST.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 text-sm text-[#334155]"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white border border-[#ECE8F0] rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#0B1F44]/10 text-[#0B1F44] flex items-center justify-center shrink-0">
              <MessageSquare className="w-4 h-4" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-[#0D1326]">
                Interview Preparation Guide
              </h2>
              <p className="text-xs text-[#64748B]">
                Structured preparation pillars for technical &amp; HR rounds
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            {INTERVIEW_MODULES.map((mod) => (
              <div
                key={mod.title}
                className="rounded-xl border border-[#ECE8F0] bg-[#FAF9FC] p-3.5 space-y-1"
              >
                <div className="text-xs font-bold text-[#0D1326]">{mod.title}</div>
                <p className="text-xs text-[#475569] leading-relaxed">
                  {mod.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Configured Opportunities */}
      <div className="bg-white border border-[#ECE8F0] rounded-2xl p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#9A144A] font-semibold">
              Curated Board
            </span>
            <h2 className="font-display text-xl font-bold text-[#0D1326] mt-0.5">
              Available Opportunities
            </h2>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter role, company, domain..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#CBD5E1] text-xs focus:outline-none focus:border-[#9A144A]"
            />
          </div>
        </div>

        {loading ? (
          <div className="py-10 flex items-center justify-center gap-2 text-sm text-[#64748B]">
            <Loader2 className="w-4 h-4 animate-spin text-[#9A144A]" />
            Loading placement opportunities...
          </div>
        ) : filteredOpportunities.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-[#FAF9FC] p-8 text-center">
            <Briefcase className="w-9 h-9 text-[#9A144A]/70 mx-auto mb-3" />
            <h3 className="font-display text-base font-bold text-[#0D1326]">
              {opportunities.length === 0
                ? 'No Active Opportunities Posted Right Now'
                : 'No Opportunities Match Your Filter'}
            </h3>
            <p className="text-sm text-[#475569] mt-1.5 max-w-md mx-auto">
              Available roles and apprenticeship openings configured for Codex Solutions interns appear here. Use the resume checklist and interview preparation guide above to stay ready.
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {filteredOpportunities.map((opp) => {
              const href = safeApplyUrl(opp.applyUrl);
              return (
                <div
                  key={opp.opportunityId}
                  className="rounded-2xl border border-[#ECE8F0] p-5 flex flex-col justify-between gap-4 hover:border-[#9A144A]/35 transition-colors"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-mono font-semibold text-[#9A144A]">
                          {opp.domain}
                        </span>
                        <h3 className="font-display text-base font-bold text-[#0D1326]">
                          {opp.title}
                        </h3>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#0B1F44]/8 text-[#0B1F44] text-[11px] font-semibold shrink-0">
                        {TYPE_LABELS[opp.opportunityType] || opp.opportunityType}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#475569]">
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5 text-[#64748B]" />
                        {opp.company}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#64748B]" />
                        {opp.location}
                      </span>
                      {opp.experienceLevel && (
                        <span className="inline-flex items-center gap-1">
                          <Compass className="w-3.5 h-3.5 text-[#64748B]" />
                          {opp.experienceLevel}
                        </span>
                      )}
                    </div>

                    <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                      {opp.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#ECE8F0]">
                    <span className="text-[11px] font-mono text-[#64748B]">
                      {opp.deadline ? `Deadline: ${opp.deadline}` : 'Open until filled'}
                    </span>
                    {href ? (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#C2185B] to-[#9A144A] text-white text-xs font-semibold hover:opacity-95"
                      >
                        Apply Externally
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <span className="text-xs text-[#64748B] font-medium">
                        See instructions above
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
