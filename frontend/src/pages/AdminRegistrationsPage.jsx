import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Search, XCircle } from 'lucide-react';
import { adminApi, eventsApi, registrationsApi } from '../services/api';
import { formatDateTime } from '../utils/formatters';
import AlertBanner from '../components/AlertBanner';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';

export default function AdminRegistrationsPage() {
  const [registrations, setRegistrations] = useState([]);
  const [events, setEvents] = useState([]);
  const [filters, setFilters] = useState({
    eventId: 'All',
    status: 'All',
    search: '',
  });
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const loadEventsList = useCallback(async () => {
    try {
      const res = await eventsApi.list();
      setEvents(res.events || []);
    } catch {
      setEvents([]);
    }
  }, []);

  const loadRegistrations = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.registrations(filters);
      setRegistrations(res.registrations || []);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadEventsList();
  }, [loadEventsList]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadRegistrations();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadRegistrations]);

  const handleAdminCancel = async (regId) => {
    if (
      !window.confirm(
        'Cancel this registration? If CONFIRMED, the earliest WAITLISTED student will be promoted automatically.'
      )
    ) {
      return;
    }

    setCancellingId(regId);
    setFeedback({ type: '', message: '' });
    try {
      const res = await registrationsApi.cancel(regId);
      setFeedback({ type: 'success', message: res.message });
      await loadRegistrations();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/admin/dashboard"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Admin Dashboard
      </Link>

      <div className="mb-6">
        <h1 className="text-3xl font-extrabold text-slate-900">Manage Registrations</h1>
        <p className="mt-1 text-sm text-slate-600">
          Inspect confirmed participants, monitor FIFO waitlists, and manage cancellations.
        </p>
      </div>

      <div className="mb-5">
        <AlertBanner
          type={feedback.type}
          message={feedback.message}
          onClose={() => setFeedback({ type: '', message: '' })}
        />
      </div>

      {/* Filters */}
      <div className="mb-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            placeholder="Search student, email, or REG ID..."
            className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <select
          value={filters.eventId}
          onChange={(e) => setFilters({ ...filters, eventId: e.target.value })}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
        >
          <option value="All">All Events</option>
          {events.map((ev) => (
            <option key={ev._id} value={ev._id}>
              {ev.title}
            </option>
          ))}
        </select>

        <select
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
        >
          <option value="All">All Statuses</option>
          <option value="CONFIRMED">CONFIRMED</option>
          <option value="WAITLISTED">WAITLISTED</option>
          <option value="CANCELLED">CANCELLED</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading registration records..." />
      ) : registrations.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
          No registrations match the current filters.
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3">Registration ID</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Event</th>
                  <th className="px-4 py-3">Status / Queue</th>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {registrations.map((reg) => (
                  <tr key={reg._id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4 font-mono text-xs font-bold text-slate-800">
                      {reg.registrationId}
                    </td>
                    <td className="px-4 py-4">
                      <div className="font-semibold text-slate-900">
                        {reg.studentId?.name || 'Unknown'}
                      </div>
                      <div className="text-xs text-slate-500">{reg.studentId?.email}</div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="font-semibold text-slate-800">
                        {reg.eventId?.title || 'Deleted Event'}
                      </div>
                      {reg.eventId && (
                        <div className="text-xs text-slate-500">
                          Seats: {reg.eventId.confirmedCount}/{reg.eventId.capacity}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge
                        status={reg.status}
                        waitlistPosition={reg.waitlistPosition}
                      />
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-600">
                      {formatDateTime(reg.registrationDate)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {reg.status !== 'CANCELLED' ? (
                        <button
                          type="button"
                          disabled={cancellingId === reg._id}
                          onClick={() => handleAdminCancel(reg._id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          {cancellingId === reg._id ? 'Cancelling...' : 'Cancel'}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Closed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
