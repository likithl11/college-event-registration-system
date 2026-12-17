import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Edit,
  Plus,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { adminApi, eventsApi } from '../services/api';
import { formatDate } from '../utils/formatters';
import AlertBanner from '../components/AlertBanner';
import LoadingSpinner from '../components/LoadingSpinner';

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.dashboard();
      setData(res);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleDelete = async (eventId, title) => {
    if (
      !window.confirm(
        `Delete "${title}"? This will also remove all registration records for this event.`
      )
    ) {
      return;
    }

    setDeletingId(eventId);
    setFeedback({ type: '', message: '' });
    try {
      const res = await eventsApi.remove(eventId);
      setFeedback({ type: 'success', message: res.message });
      await loadDashboard();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading admin analytics..." />;
  }

  const stats = data?.stats || {};
  const eventStats = data?.eventStats || [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">Admin Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Monitor events, seat capacity, waitlists, and student interest matching.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/admin/registrations"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ClipboardList className="h-4 w-4 text-indigo-600" />
            Manage Registrations
          </Link>
          <Link
            to="/admin/events/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Create New Event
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

      {/* KPI Grid */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">Total Events</span>
            <Calendar className="h-5 w-5 text-indigo-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{stats.totalEvents || 0}</p>
          <p className="mt-1 text-xs text-slate-500">
            {stats.upcomingEvents || 0} upcoming events
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">
              Registered Students
            </span>
            <Users className="h-5 w-5 text-teal-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            {stats.totalRegisteredStudents || 0}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Out of {stats.totalStudents || 0} student accounts
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">
              Confirmed Bookings
            </span>
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-emerald-700">
            {stats.totalConfirmed || 0}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {stats.totalAvailableSeats || 0} seats remaining (upcoming)
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">
              Waitlisted Students
            </span>
            <Clock className="h-5 w-5 text-amber-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-amber-600">
            {stats.totalWaitlisted || 0}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {stats.totalRegistrations || 0} total active registrations
          </p>
        </div>
      </div>

      {/* Event-wise Matching & Registration Statistics Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-bold text-slate-900">
            Event-Wise Matching &amp; Registration Statistics
          </h2>
          <p className="text-xs text-slate-500">
            Live seat utilization, FIFO waitlist queues, and potential student interest matches.
          </p>
        </div>

        {eventStats.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No events created yet. Click &ldquo;Create New Event&rdquo; to publish one.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3">Event</th>
                  <th className="px-4 py-3">Date &amp; Venue</th>
                  <th className="px-4 py-3">Seats (Confirmed / Cap)</th>
                  <th className="px-4 py-3">Available</th>
                  <th className="px-4 py-3">Waitlist</th>
                  <th className="px-4 py-3">Smart Match Reach</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {eventStats.map((ev) => (
                  <tr key={ev._id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4">
                      <Link
                        to={`/events/${ev._id}`}
                        className="font-bold text-slate-900 hover:text-indigo-600"
                      >
                        {ev.title}
                      </Link>
                      <div className="mt-1 flex flex-wrap gap-1">
                        <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                          {ev.category}
                        </span>
                        {ev.interestTags.slice(0, 2).map((tag) => (
                          <span
                            key={tag}
                            className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-600">
                      <div className="font-medium text-slate-800">{formatDate(ev.date)}</div>
                      <div>{ev.venue}</div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-xs font-bold text-slate-800">
                        {ev.confirmedCount} / {ev.capacity} ({ev.fillPercentage}%)
                      </div>
                      <div className="mt-1.5 h-1.5 w-24 overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-indigo-600"
                          style={{ width: `${ev.fillPercentage}%` }}
                        />
                      </div>
                    </td>
                    <td className="px-4 py-4 text-xs font-bold text-emerald-700">
                      {ev.availableSeats}
                    </td>
                    <td className="px-4 py-4 text-xs font-bold text-amber-600">
                      {ev.waitlistedCount}
                    </td>
                    <td className="px-4 py-4 text-xs">
                      <span className="inline-flex items-center gap-1 font-semibold text-teal-700">
                        <Sparkles className="h-3.5 w-3.5" />
                        {ev.matchingStudentsCount} student(s)
                      </span>
                      <div className="text-[11px] text-slate-500">
                        Avg match: {ev.avgMatchPercentage}%
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          ev.status === 'Open'
                            ? 'bg-emerald-100 text-emerald-800'
                            : ev.status === 'Waitlist Only'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {ev.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          to={`/admin/events/${ev._id}/edit`}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-indigo-600"
                          title="Edit event"
                        >
                          <Edit className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          disabled={deletingId === ev._id}
                          onClick={() => handleDelete(ev._id, ev.title)}
                          className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                          title="Delete event"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
