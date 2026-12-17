import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Ticket } from 'lucide-react';
import { registrationsApi } from '../services/api';
import { formatDate, formatDateTime, isPastEvent } from '../utils/formatters';
import AlertBanner from '../components/AlertBanner';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';

export default function MyRegistrationsPage() {
  const [registrations, setRegistrations] = useState([]);
  const [summary, setSummary] = useState(null);
  const [tab, setTab] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const loadRegistrations = useCallback(async () => {
    setLoading(true);
    try {
      const res = await registrationsApi.my();
      setRegistrations(res.registrations || []);
      setSummary(res.summary);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRegistrations();
  }, [loadRegistrations]);

  const handleCancel = async (id, status) => {
    const promptMsg =
      status === 'CONFIRMED'
        ? 'Cancel this confirmed registration? Your seat will automatically pass to the earliest waitlisted student if any.'
        : 'Remove yourself from the waitlist for this event?';

    if (!window.confirm(promptMsg)) return;

    setFeedback({ type: '', message: '' });
    setCancellingId(id);
    try {
      const res = await registrationsApi.cancel(id);
      setFeedback({ type: 'info', message: res.message });
      await loadRegistrations();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setCancellingId(null);
    }
  };

  const filtered = registrations.filter((reg) => {
    if (tab === 'ALL') return true;
    if (tab === 'HISTORY') {
      return reg.eventId && isPastEvent(reg.eventId.date);
    }
    return reg.status === tab;
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">My Registrations</h1>
          <p className="mt-1 text-sm text-slate-600">
            View unique registration IDs, live waitlist positions, and manage bookings.
          </p>
        </div>
        <Link
          to="/events"
          className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Find More Events
        </Link>
      </div>

      <div className="mb-5">
        <AlertBanner
          type={feedback.type}
          message={feedback.message}
          onClose={() => setFeedback({ type: '', message: '' })}
        />
      </div>

      {/* Filter Tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        {[
          { id: 'ALL', label: `All (${summary?.total || 0})` },
          { id: 'CONFIRMED', label: `Confirmed (${summary?.confirmed || 0})` },
          { id: 'WAITLISTED', label: `Waitlisted (${summary?.waitlisted || 0})` },
          { id: 'CANCELLED', label: `Cancelled (${summary?.cancelled || 0})` },
          { id: 'HISTORY', label: 'Past Events' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              tab === item.id
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading your registrations..." />
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Ticket className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-2 font-semibold text-slate-700">No registrations in this view</p>
          <p className="mt-1 text-sm text-slate-500">
            Browse campus events and reserve your seat to see them listed here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((reg) => {
            const ev = reg.eventId;
            const past = ev ? isPastEvent(ev.date) : false;

            return (
              <div
                key={reg._id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:flex-row md:items-center"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <StatusBadge
                      status={reg.status}
                      waitlistPosition={reg.waitlistPosition}
                    />
                    <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-700">
                      <Ticket className="h-3 w-3 text-indigo-600" />
                      {reg.registrationId}
                    </span>
                    {ev?.category && (
                      <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                        {ev.category}
                      </span>
                    )}
                  </div>

                  {ev ? (
                    <>
                      <Link
                        to={`/events/${ev._id}`}
                        className="block text-lg font-bold text-slate-900 hover:text-indigo-600"
                      >
                        {ev.title}
                      </Link>
                      <div className="flex flex-wrap gap-4 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-indigo-500" />
                          {formatDate(ev.date)} at {ev.time}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-indigo-500" />
                          {ev.venue}
                        </span>
                      </div>
                    </>
                  ) : (
                    <p className="text-sm font-semibold text-slate-600">
                      Event no longer available
                    </p>
                  )}

                  <p className="text-xs text-slate-400">
                    Registered on {formatDateTime(reg.registrationDate)}
                    {reg.promotedAt
                      ? ` • Auto-promoted on ${formatDateTime(reg.promotedAt)}`
                      : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {ev && (
                    <Link
                      to={`/events/${ev._id}`}
                      className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      View Event
                    </Link>
                  )}
                  {reg.status !== 'CANCELLED' && !past && (
                    <button
                      type="button"
                      disabled={cancellingId === reg._id}
                      onClick={() => handleCancel(reg._id, reg.status)}
                      className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                    >
                      {cancellingId === reg._id ? 'Cancelling...' : 'Cancel Registration'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
