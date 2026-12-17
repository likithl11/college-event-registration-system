import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  Clock,
  Edit3,
  History,
  Sparkles,
  Ticket,
} from 'lucide-react';
import { authApi, eventsApi, registrationsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import AlertBanner from '../components/AlertBanner';
import EventCard from '../components/EventCard';
import InterestSelector from '../components/InterestSelector';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import { formatDate, isPastEvent } from '../utils/formatters';

export default function StudentDashboardPage() {
  const { user, updateUser } = useAuth();

  const [recData, setRecData] = useState({
    hasMatches: true,
    recommended: [],
    alternatives: [],
  });
  const [regData, setRegData] = useState({
    summary: {
      total: 0,
      totalActive: 0,
      confirmed: 0,
      waitlisted: 0,
      upcomingCount: 0,
      historyCount: 0,
    },
    registrations: [],
  });
  const [loading, setLoading] = useState(true);
  const [registeringId, setRegisteringId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [editingInterests, setEditingInterests] = useState(false);
  const [selectedInterests, setSelectedInterests] = useState(user?.interests || []);
  const [savingInterests, setSavingInterests] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [recRes, regRes] = await Promise.all([
        eventsApi.recommended(),
        registrationsApi.my(),
      ]);
      setRecData(recRes);
      setRegData(regRes);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    setSelectedInterests(user?.interests || []);
  }, [user?.interests]);

  const handleQuickRegister = async (eventId) => {
    setFeedback({ type: '', message: '' });
    setRegisteringId(eventId);
    try {
      const res = await registrationsApi.register(eventId);
      setFeedback({ type: 'success', message: res.message });
      await loadDashboard();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setRegisteringId(null);
    }
  };

  const handleCancelRegistration = async (registrationId) => {
    setFeedback({ type: '', message: '' });
    setCancellingId(registrationId);
    try {
      const res = await registrationsApi.cancel(registrationId);
      setFeedback({ type: 'info', message: res.message });
      await loadDashboard();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setCancellingId(null);
    }
  };

  const handleSaveInterests = async () => {
    setSavingInterests(true);
    setFeedback({ type: '', message: '' });
    try {
      const res = await authApi.updateInterests(selectedInterests);
      updateUser(res.user);
      setEditingInterests(false);
      setFeedback({
        type: 'success',
        message: 'Interests updated! Smart Event Recommendations refreshed.',
      });
      await loadDashboard();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setSavingInterests(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading your personalized student dashboard..." />;
  }

  const upcomingRegistrations = regData.registrations.filter(
    (r) => r.eventId && !isPastEvent(r.eventId.date) && r.status !== 'CANCELLED'
  );
  const historyRegistrations = regData.registrations.filter(
    (r) => r.eventId && isPastEvent(r.eventId.date) && r.status === 'CONFIRMED'
  );

  const recommendedList = recData.hasMatches ? recData.recommended : recData.alternatives;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            Welcome, {user?.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track your registrations, waitlist ranks, and AI-free Smart Event Matches.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setEditingInterests((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100"
          >
            <Edit3 className="h-4 w-4" />
            {editingInterests ? 'Close Interest Editor' : 'Edit Interests'}
          </button>
          <Link
            to="/events"
            className="inline-flex items-center rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            Browse All Events
          </Link>
        </div>
      </div>

      <div className="mb-6">
        <AlertBanner
          type={feedback.type}
          message={feedback.message}
          onClose={() => setFeedback({ type: '', message: '' })}
        />
      </div>

      {/* Editable Interests Drawer */}
      {editingInterests && (
        <div className="mb-8 rounded-2xl border border-indigo-200 bg-white p-6 shadow-sm">
          <h2 className="mb-1 text-base font-bold text-slate-900">
            Update Your Event Interests
          </h2>
          <p className="mb-4 text-xs text-slate-500">
            Your &ldquo;Recommended For You&rdquo; section automatically recalculates match
            percentages from these tags.
          </p>
          <InterestSelector
            selected={selectedInterests}
            onChange={setSelectedInterests}
          />
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedInterests(user?.interests || []);
                setEditingInterests(false);
              }}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={savingInterests}
              onClick={handleSaveInterests}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {savingInterests ? 'Saving...' : 'Save & Recalculate Matches'}
            </button>
          </div>
        </div>
      )}

      {/* Summary Metric Cards */}
      <div className="mb-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Total Registered
            </span>
            <Ticket className="h-5 w-5 text-indigo-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            {regData.summary.totalActive}
          </p>
          <p className="mt-1 text-xs text-slate-500">Active confirmed &amp; waitlisted</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Upcoming Registered
            </span>
            <CalendarCheck className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            {regData.summary.upcomingCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {regData.summary.confirmed} total confirmed
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Waitlisted Events
            </span>
            <Clock className="h-5 w-5 text-amber-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            {regData.summary.waitlisted}
          </p>
          <p className="mt-1 text-xs text-slate-500">Auto-promoted in FIFO order</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Event History
            </span>
            <History className="h-5 w-5 text-slate-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            {regData.summary.historyCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">Completed past events</p>
        </div>
      </div>

      {/* Recommended For You Section */}
      <section className="mb-12">
        <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              <Sparkles className="h-3.5 w-3.5" />
              Smart Event Match
            </div>
            <h2 className="mt-2 text-2xl font-extrabold text-slate-900">
              Recommended For You
            </h2>
            <p className="text-sm text-slate-600">
              {recData.hasMatches
                ? `Sorted from highest to lowest match based on your interests: ${(
                    user?.interests || []
                  ).join(', ')}.`
                : 'No direct interest matches found right now — showing upcoming campus events as alternatives.'}
            </p>
          </div>
        </div>

        {recommendedList.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            No upcoming events are currently scheduled.
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {recommendedList.map((event) => (
              <EventCard
                key={event._id}
                event={event}
                showMatchBadge={true}
                onQuickRegister={handleQuickRegister}
                registeringId={registeringId}
              />
            ))}
          </div>
        )}
      </section>

      {/* Upcoming Registered Events & History */}
      <div className="grid gap-8 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-900">Upcoming Registered Events</h3>
            <Link
              to="/my-registrations"
              className="text-xs font-semibold text-indigo-600 hover:underline"
            >
              Manage all &rarr;
            </Link>
          </div>

          {upcomingRegistrations.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              You have no upcoming registrations yet.
            </p>
          ) : (
            <div className="space-y-3">
              {upcomingRegistrations.map((reg) => (
                <div
                  key={reg._id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/events/${reg.eventId._id}`}
                        className="font-bold text-slate-900 hover:text-indigo-600"
                      >
                        {reg.eventId.title}
                      </Link>
                      <StatusBadge
                        status={reg.status}
                        waitlistPosition={reg.waitlistPosition}
                      />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {formatDate(reg.eventId.date)} • {reg.eventId.time} •{' '}
                      {reg.eventId.venue}
                    </p>
                    <p className="mt-1 font-mono text-[11px] font-semibold text-slate-600">
                      ID: {reg.registrationId}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={cancellingId === reg._id}
                    onClick={() => handleCancelRegistration(reg._id)}
                    className="shrink-0 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                  >
                    {cancellingId === reg._id ? 'Cancelling...' : 'Cancel'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-lg font-bold text-slate-900">Event History</h3>
          {historyRegistrations.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              Completed events you attended will appear here after the event date.
            </p>
          ) : (
            <div className="space-y-3">
              {historyRegistrations.map((reg) => (
                <div
                  key={reg._id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-4"
                >
                  <div>
                    <p className="font-bold text-slate-800">{reg.eventId.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {formatDate(reg.eventId.date)} • {reg.eventId.venue}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-slate-500">
                      {reg.registrationId}
                    </p>
                  </div>
                  <StatusBadge status={reg.status} />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
