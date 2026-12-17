import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck,
  Clock,
  Cpu,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { eventsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import EventCard from '../components/EventCard';
import LoadingSpinner from '../components/LoadingSpinner';

export default function HomePage() {
  const { isAuthenticated, isAdmin, isStudent } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    eventsApi
      .list({ upcoming: 'true' })
      .then((res) => {
        if (active) setEvents((res.events || []).slice(0, 3));
      })
      .catch(() => {
        if (active) setEvents([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-indigo-900 text-white">
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#818cf8_1px,transparent_1px)] [background-size:24px_24px]" />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/20 px-3.5 py-1 text-xs font-semibold text-indigo-200">
                <Sparkles className="h-3.5 w-3.5 text-teal-300" />
                Smart Event Match &amp; Auto FIFO Waitlist
              </div>
              <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
                Discover &amp; Register for Campus Events{' '}
                <span className="bg-gradient-to-r from-teal-300 to-indigo-300 bg-clip-text text-transparent">
                  Without the Hassle
                </span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
                Explore hackathons, technical workshops, cultural fests, and sports meets.
                Get personalized recommendations based on your interests and never miss a
                seat with automatic waitlist promotion.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/events"
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/30 transition hover:bg-indigo-400"
                >
                  Explore Events
                  <ArrowRight className="h-4 w-4" />
                </Link>

                {!isAuthenticated && (
                  <Link
                    to="/signup"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-bold text-white backdrop-blur transition hover:bg-white/20"
                  >
                    Create Student Account
                  </Link>
                )}

                {isStudent && (
                  <Link
                    to="/student/dashboard"
                    className="inline-flex items-center gap-2 rounded-xl border border-teal-400/40 bg-teal-500/20 px-5 py-3 text-sm font-bold text-teal-100 transition hover:bg-teal-500/30"
                  >
                    Open Student Dashboard
                  </Link>
                )}

                {isAdmin && (
                  <Link
                    to="/admin/dashboard"
                    className="inline-flex items-center gap-2 rounded-xl border border-amber-300/40 bg-amber-500/20 px-5 py-3 text-sm font-bold text-amber-100 transition hover:bg-amber-500/30"
                  >
                    Open Admin Dashboard
                  </Link>
                )}
              </div>
            </div>

            {/* Feature Highlights Card */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-white/10 p-5 backdrop-blur-md">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500/20 text-teal-300">
                  <Sparkles className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold">Smart Event Matching</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  Select your interests like AI, Web Dev, or Robotics and get ranked
                  match percentages for every campus event.
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/10 p-5 backdrop-blur-md">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
                  <Clock className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold">Automatic Waitlist</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  Event full? Join a fair FIFO queue. When a spot opens, the earliest
                  waitlisted student is automatically confirmed.
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/10 p-5 backdrop-blur-md">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300">
                  <CalendarCheck className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold">Instant Registration ID</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  Every confirmed or waitlisted booking generates a unique Registration ID
                  with duplicate prevention and capacity guards.
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/10 p-5 backdrop-blur-md">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold">Admin Analytics</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  Administrators track live seat counts, waitlists, and interest-match
                  insights across every event from one console.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:grid-cols-3">
          <div className="flex items-start gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 font-bold text-indigo-600">
              1
            </div>
            <div>
              <h3 className="font-bold text-slate-900">Pick Your Interests</h3>
              <p className="mt-1 text-sm text-slate-600">
                Sign up as a student and tag topics like AI, Coding, Sports, or Cultural
                Activities.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 font-bold text-teal-600">
              2
            </div>
            <div>
              <h3 className="font-bold text-slate-900">Get Matched &amp; Register</h3>
              <p className="mt-1 text-sm text-slate-600">
                View your personalized match score and claim a seat—or enter the live
                waitlist—in one click.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 font-bold text-amber-600">
              3
            </div>
            <div>
              <h3 className="font-bold text-slate-900">Track &amp; Auto-Promote</h3>
              <p className="mt-1 text-sm text-slate-600">
                Monitor your registration ID and waitlist rank in real time as seats open
                automatically.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Upcoming Events */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">Upcoming Campus Events</h2>
            <p className="mt-1 text-sm text-slate-600">
              Explore what is happening next across departments and clubs.
            </p>
          </div>
          <Link
            to="/events"
            className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            View all events
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading featured events..." />
        ) : events.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <Users className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-2 text-sm font-medium text-slate-600">
              No upcoming events published yet. Check back soon or log in as Admin to add
              events.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event._id} event={event} />
            ))}
          </div>
        )}

        {/* DevOps Architecture Note */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-100/80 px-6 py-5 sm:flex-row">
          <div className="flex items-center gap-3">
            <Cpu className="h-6 w-6 text-indigo-600" />
            <div>
              <h4 className="text-sm font-bold text-slate-900">
                Production-Ready DevOps Pipeline
              </h4>
              <p className="text-xs text-slate-600">
                Containerized with Docker Compose, tested via Jest + Supertest, automated
                with Jenkins, and deployable to AWS EC2.
              </p>
            </div>
          </div>
          <Link
            to="/login"
            className="shrink-0 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Portal Sign In
          </Link>
        </div>
      </section>
    </div>
  );
}
