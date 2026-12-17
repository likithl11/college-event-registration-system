import { useCallback, useEffect, useState } from 'react';
import { Filter, Search } from 'lucide-react';
import { eventsApi, registrationsApi } from '../services/api';
import { EVENT_CATEGORIES, INTEREST_OPTIONS } from '../constants/interests';
import { useAuth } from '../context/AuthContext';
import AlertBanner from '../components/AlertBanner';
import EventCard from '../components/EventCard';
import LoadingSpinner from '../components/LoadingSpinner';

export default function EventsPage() {
  const { isStudent } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', message: '' });
  const [registeringId, setRegisteringId] = useState(null);

  const [filters, setFilters] = useState({
    search: '',
    category: 'All',
    interest: 'All',
    availability: 'All',
    sort: 'date',
  });

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await eventsApi.list(filters);
      setEvents(res.events || []);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadEvents();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadEvents]);

  const handleQuickRegister = async (eventId) => {
    setFeedback({ type: '', message: '' });
    setRegisteringId(eventId);
    try {
      const res = await registrationsApi.register(eventId);
      setFeedback({ type: 'success', message: res.message });
      await loadEvents();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setRegisteringId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="text-3xl font-extrabold text-slate-900">College Events</h1>
        <p className="mt-1 text-sm text-slate-600">
          Search, filter by category or interest tag, and register before seats fill up.
        </p>
      </div>

      <div className="mb-5">
        <AlertBanner
          type={feedback.type}
          message={feedback.message}
          onClose={() => setFeedback({ type: '', message: '' })}
        />
      </div>

      {/* Filter Bar */}
      <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              placeholder="Search title, venue, or keyword..."
              className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <select
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value })}
            aria-label="Filter by category"
            className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
          >
            <option value="All">All Categories</option>
            {EVENT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={filters.interest}
            onChange={(e) => setFilters({ ...filters, interest: e.target.value })}
            aria-label="Filter by interest"
            className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
          >
            <option value="All">All Interests</option>
            {INTEREST_OPTIONS.map((tag) => (
              <option key={tag} value={tag}>
                {tag}
              </option>
            ))}
          </select>

          <select
            value={filters.sort}
            onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
            aria-label="Sort events"
            className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
          >
            <option value="date">Sort: Soonest Date</option>
            {isStudent && <option value="match">Sort: Best Match %</option>}
            <option value="popular">Sort: Most Popular</option>
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 font-semibold text-slate-500">
              <Filter className="h-3.5 w-3.5" /> Availability:
            </span>
            {[
              { value: 'All', label: 'All' },
              { value: 'open', label: 'Open Seats' },
              { value: 'waitlist', label: 'Waitlist Only' },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setFilters({ ...filters, availability: opt.value })}
                className={`rounded-full px-3 py-1 font-semibold transition ${
                  filters.availability === opt.value
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              setFilters({
                search: '',
                category: 'All',
                interest: 'All',
                availability: 'All',
                sort: 'date',
              })
            }
            className="text-xs font-semibold text-indigo-600 hover:underline"
          >
            Reset Filters
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading campus events..." />
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-semibold text-slate-700">No matching events found</p>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing your search or choosing a different category/interest tag.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard
              key={event._id}
              event={event}
              onQuickRegister={isStudent ? handleQuickRegister : null}
              registeringId={registeringId}
            />
          ))}
        </div>
      )}
    </div>
  );
}
