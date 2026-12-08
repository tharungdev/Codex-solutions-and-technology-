import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  PlayCircle,
  Radio,
  UserCheck,
  Video,
} from 'lucide-react';
import {
  apiToggleWorkshopRegistration,
  fetchPublishedWorkshops,
  fetchStudentWorkshopRegistrations,
} from '../../portalApi';
import type {
  InternshipStudent,
  WorkshopRegistration,
  WorkshopSession,
} from '../../types';

interface WorkshopsSectionProps {
  token: string;
  student: InternshipStudent;
  onNotify: (msg: string) => void;
}

function safeHref(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9][a-z0-9.-]+\.[a-z]{2,}(\/\S*)?$/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return null;
}

export function WorkshopsSection({
  token,
  student,
  onNotify,
}: WorkshopsSectionProps) {
  const [sessions, setSessions] = useState<WorkshopSession[]>([]);
  const [registrations, setRegistrations] = useState<
    Record<string, WorkshopRegistration>
  >({});
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'upcoming' | 'previous' | 'registered'>(
    'upcoming'
  );
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchPublishedWorkshops()
      .then(async (list) => {
        if (!active) return;
        setSessions(list);
        if (list.length > 0) {
          const map = await fetchStudentWorkshopRegistrations(
            token,
            list.map((s) => s.workshopId)
          );
          if (active) setRegistrations(map);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const upcomingSessions = useMemo(
    () => sessions.filter((s) => s.status === 'upcoming' || s.status === 'live'),
    [sessions]
  );

  const previousSessions = useMemo(
    () => sessions.filter((s) => s.status === 'completed'),
    [sessions]
  );

  const registeredSessions = useMemo(
    () =>
      sessions.filter(
        (s) => registrations[s.workshopId]?.status === 'registered'
      ),
    [sessions, registrations]
  );

  const visibleSessions =
    filter === 'upcoming'
      ? upcomingSessions
      : filter === 'previous'
      ? previousSessions
      : registeredSessions;

  const handleToggleRegister = async (session: WorkshopSession) => {
    const isRegistered =
      registrations[session.workshopId]?.status === 'registered';
    setSavingId(session.workshopId);
    try {
      const updated = await apiToggleWorkshopRegistration(
        token,
        student,
        session.workshopId,
        isRegistered ? 'cancelled' : 'registered'
      );
      setRegistrations((prev) => ({
        ...prev,
        [session.workshopId]: updated,
      }));
      onNotify(
        isRegistered
          ? `Registration cancelled for "${session.title}".`
          : `Registered for "${session.title}"!`
      );
    } catch (err) {
      onNotify(
        err instanceof Error
          ? err.message
          : 'Could not update workshop registration.'
      );
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6" data-tour="tour-portal-workshops">
      <div className="bg-white border border-[#ECE8F0] rounded-2xl p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#9A144A] font-semibold">
              Live Learning
            </span>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0D1326] mt-1">
              Workshop &amp; Live Class
            </h2>
            <p className="text-sm text-[#475569] mt-1 max-w-2xl">
              Join scheduled workshops, domain mentorship classes, and past session recordings managed by the Codex Solutions team.
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-[#ECE8F0] bg-[#FAF9FC] p-1 gap-1">
            {(
              [
                {
                  id: 'upcoming',
                  label: `Upcoming & Live (${upcomingSessions.length})`,
                },
                {
                  id: 'registered',
                  label: `Registered (${registeredSessions.length})`,
                },
                {
                  id: 'previous',
                  label: `Previous (${previousSessions.length})`,
                },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  filter === item.id
                    ? 'bg-[#9A144A] text-white shadow-2xs'
                    : 'text-[#475569] hover:text-[#9A144A]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-sm text-[#64748B]">
            <Loader2 className="w-4 h-4 animate-spin text-[#9A144A]" />
            Loading workshops and live classes...
          </div>
        ) : visibleSessions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-[#FAF9FC] p-8 text-center">
            <Video className="w-9 h-9 text-[#9A144A]/70 mx-auto mb-3" />
            <h3 className="font-display text-base font-bold text-[#0D1326]">
              {filter === 'upcoming'
                ? 'No Upcoming Workshops Scheduled Right Now'
                : filter === 'registered'
                ? 'You Have Not Registered for Any Session Yet'
                : 'No Previous Session Recordings Posted Yet'}
            </h3>
            <p className="text-sm text-[#475569] mt-1.5 max-w-md mx-auto">
              Sessions published by administrators from the Codex Admin Dashboard will appear here automatically with schedule timings and meeting links.
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {visibleSessions.map((session) => {
              const isRegistered =
                registrations[session.workshopId]?.status === 'registered';
              const meetHref = safeHref(session.meetingUrl);
              const recHref = safeHref(session.recordingUrl);
              const isPast = session.status === 'completed';

              return (
                <div
                  key={session.workshopId}
                  className="rounded-2xl border border-[#ECE8F0] bg-white p-5 flex flex-col justify-between gap-4 hover:border-[#9A144A]/35 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {session.status === 'live' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-bold">
                            <Radio className="w-3 h-3 animate-pulse" />
                            LIVE NOW
                          </span>
                        ) : session.status === 'upcoming' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold">
                            Upcoming
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-[11px] font-semibold">
                            Completed
                          </span>
                        )}
                        <span className="text-[11px] font-mono font-semibold text-[#9A144A]">
                          {session.domain}
                        </span>
                      </div>
                      {isRegistered && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-semibold shrink-0">
                          <CheckCircle2 className="w-3 h-3" />
                          Registered
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="font-display text-lg font-bold text-[#0D1326]">
                        {session.title}
                      </h3>
                      {session.description && (
                        <p className="text-sm text-[#475569] mt-1 leading-relaxed">
                          {session.description}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#475569] pt-1">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#9A144A]" />
                        {session.scheduledDate}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#9A144A]" />
                        {session.scheduledTime} ({session.durationMinutes} min)
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5 text-[#9A144A]" />
                        {session.instructor}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-[#ECE8F0]">
                    {!isPast && (
                      <button
                        type="button"
                        disabled={savingId === session.workshopId}
                        onClick={() => handleToggleRegister(session)}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
                          isRegistered
                            ? 'border border-[#CBD5E1] bg-white text-[#475569] hover:bg-slate-50'
                            : 'bg-gradient-to-r from-[#C2185B] to-[#9A144A] text-white hover:opacity-95'
                        }`}
                      >
                        {savingId === session.workshopId && (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        )}
                        {isRegistered ? 'Cancel Registration' : 'Register Seat'}
                      </button>
                    )}

                    {!isPast && meetHref && (isRegistered || session.status === 'live') && (
                      <a
                        href={meetHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B1F44] hover:opacity-95 text-white text-xs font-semibold"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-[#E2BE5B]" />
                        Join Live Session
                      </a>
                    )}

                    {isPast && recHref && (
                      <a
                        href={recHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B1F44] hover:opacity-95 text-white text-xs font-semibold"
                      >
                        <PlayCircle className="w-3.5 h-3.5 text-[#E2BE5B]" />
                        Watch Session Recording
                      </a>
                    )}

                    {isPast && !recHref && (
                      <span className="text-xs text-[#64748B]">
                        Session concluded — recording not uploaded yet.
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
