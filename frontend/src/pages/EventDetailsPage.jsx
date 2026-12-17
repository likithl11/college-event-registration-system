import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Sparkles,
  Tag,
  Ticket,
  Users,
} from 'lucide-react';
import { eventsApi, registrationsApi } from '../services/api';
import { FALLBACK_EVENT_IMAGE } from '../constants/interests';
import { formatDate, formatDateTime, isDeadlinePassed } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';
import AlertBanner from '../components/AlertBanner';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';

export default function EventDetailsPage() {
  const { id } = useParams();
  const { isAuthenticated, isStudent, isAdmin } = useAuth();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const loadEvent = useCallback(async () => {
    setLoading(true);
    try {
      const res = await eventsApi.getById(id);
      setEvent(res.event);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  const handleRegister = async () => {
    setFeedback({ type: '', message: '' });
    setActionLoading(true);
    try {
      const res = await registrationsApi.register(event._id);
      setFeedback({ type: 'success', message: res.message });
      await loadEvent();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!event?.myRegistration?._id) return;
    setFeedback({ type: '', message: '' });
    setActionLoading(true);
    try {
      const res = await registrationsApi.cancel(event.myRegistration._id);
      setFeedback({ type: 'info', message: res.message });
      await loadEvent();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading event details..." />;
  }

  if (!event) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <AlertBanner type="error" message={feedback.message || 'Event not found.'} />
        <Link
          to="/events"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Events
        </Link>
      </div>
    );
  }

  const availableSeats = event.availableSeats ?? Math.max(0, event.capacity - event.confirmedCount);
  const fillPct = Math.min(100, Math.round((event.confirmedCount / event.capacity) * 100));
  const deadlineClosed = isDeadlinePassed(event.registrationDeadline);
  const isFull = availableSeats === 0;
  const myReg = event.myRegistration;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/events"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to all events
      </Link>

      <div className="mb-5">
        <AlertBanner
          type={feedback.type}
          message={feedback.message}
          onClose={() => setFeedback({ type: '', message: '' })}
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="relative h-64 w-full bg-slate-100 sm:h-80">
          <img
            src={event.image || FALLBACK_EVENT_IMAGE}
            alt={event.title}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = FALLBACK_EVENT_IMAGE;
            }}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/70 via-transparent to-transparent" />
          <div className="absolute bottom-5 left-6 right-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-block rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-slate-900">
                {event.category}
              </span>
              <h1 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">
                {event.title}
              </h1>
            </div>
            {typeof event.matchPercentage === 'number' && event.matchPercentage > 0 && (
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-4 py-1.5 text-sm font-bold text-white shadow">
                <Sparkles className="h-4 w-4" />
                {event.matchPercentage}% Interest Match
              </div>
            )}
          </div>
        </div>

        <div className="grid gap-8 p-6 lg:grid-cols-3 sm:p-8">
          {/* Left column: Description & Tags */}
          <div className="space-y-6 lg:col-span-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900">About This Event</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                {event.description}
              </p>
            </div>

            <div>
              <h3 className="mb-2.5 flex items-center gap-1.5 text-sm font-bold text-slate-800">
                <Tag className="h-4 w-4 text-indigo-600" />
                Interest Tags
              </h3>
              <div className="flex flex-wrap gap-2">
                {(event.interestTags || []).length === 0 ? (
                  <span className="text-xs text-slate-500">General campus interest</span>
                ) : (
                  event.interestTags.map((tag) => {
                    const matched = event.matchedTags?.includes(tag);
                    return (
                      <span
                        key={tag}
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          matched
                            ? 'bg-emerald-100 text-emerald-800 ring-1 ring-emerald-300'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {tag}
                        {matched ? ' ✓ Matches your profile' : ''}
                      </span>
                    );
                  })
                )}
              </div>
            </div>

            <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <Calendar className="mt-0.5 h-5 w-5 text-indigo-600" />
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">Event Date</p>
                  <p className="text-sm font-bold text-slate-900">{formatDate(event.date)}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-5 w-5 text-indigo-600" />
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">Time</p>
                  <p className="text-sm font-bold text-slate-900">{event.time}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 text-indigo-600" />
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">Venue</p>
                  <p className="text-sm font-bold text-slate-900">{event.venue}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Users className="mt-0.5 h-5 w-5 text-indigo-600" />
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">
                    Registration Deadline
                  </p>
                  <p className="text-sm font-bold text-slate-900">
                    {formatDateTime(event.registrationDeadline)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right column: Registration Status & Seat Card */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5 h-fit">
            <h3 className="text-base font-bold text-slate-900">Registration Status</h3>

            <div className="mt-4 space-y-2">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-slate-600">Seat Occupancy</span>
                <span className="text-slate-900">
                  {event.confirmedCount} / {event.capacity} confirmed
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full rounded-full transition-all ${
                    isFull ? 'bg-amber-500' : 'bg-indigo-600'
                  }`}
                  style={{ width: `${fillPct}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-slate-500">
                <span>{availableSeats} seats available</span>
                <span>{event.waitlistedCount || 0} on waitlist</span>
              </div>
            </div>

            <div className="mt-6 border-t border-slate-200 pt-5">
              {!isAuthenticated ? (
                <div className="space-y-3 text-center">
                  <p className="text-xs text-slate-600">
                    Sign in as a student to register for this event or join the waitlist.
                  </p>
                  <Link
                    to="/login"
                    className="block w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-center text-sm font-bold text-white hover:bg-indigo-700"
                  >
                    Login to Register
                  </Link>
                  <Link
                    to="/signup"
                    className="block w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Create Student Account
                  </Link>
                </div>
              ) : isAdmin ? (
                <div className="space-y-2">
                  <Link
                    to={`/admin/events/${event._id}/edit`}
                    className="block w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-center text-sm font-bold text-white hover:bg-indigo-700"
                  >
                    Edit Event Details
                  </Link>
                  <Link
                    to="/admin/registrations"
                    className="block w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    View Event Registrations
                  </Link>
                </div>
              ) : isStudent && myReg ? (
                <div className="space-y-4">
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-500">Your Status</span>
                      <StatusBadge
                        status={myReg.status}
                        waitlistPosition={myReg.waitlistPosition}
                      />
                    </div>
                    <div className="mt-3 flex items-center gap-2 text-xs text-slate-700">
                      <Ticket className="h-4 w-4 text-indigo-600" />
                      <span className="font-mono font-bold">{myReg.registrationId}</span>
                    </div>
                    {myReg.status === 'WAITLISTED' && (
                      <p className="mt-2 text-xs text-amber-700">
                        You are <strong>#{myReg.waitlistPosition}</strong> in the FIFO
                        waitlist. If an enrolled student cancels, you will be promoted
                        automatically.
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={handleCancel}
                    className="w-full rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-sm font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
                  >
                    {actionLoading ? 'Cancelling...' : 'Cancel Registration'}
                  </button>
                </div>
              ) : deadlineClosed ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-center text-xs font-semibold text-rose-700">
                  Registration deadline has passed. Submissions are closed.
                </div>
              ) : (
                <div className="space-y-3">
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={handleRegister}
                    className={`w-full rounded-xl px-4 py-3 text-sm font-bold text-white shadow-sm transition disabled:opacity-60 ${
                      isFull
                        ? 'bg-amber-500 hover:bg-amber-600'
                        : 'bg-indigo-600 hover:bg-indigo-700'
                    }`}
                  >
                    {actionLoading
                      ? 'Processing...'
                      : isFull
                        ? 'Join Automatic Waitlist'
                        : 'Register Now'}
                  </button>
                  <p className="text-center text-xs text-slate-500">
                    {isFull
                      ? 'All seats are currently booked. Joining places you in FIFO queue order.'
                      : 'Instant confirmation with unique Registration ID.'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
