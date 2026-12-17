import { Link } from 'react-router-dom';
import { Calendar, Clock, MapPin, Sparkles, Users } from 'lucide-react';
import { FALLBACK_EVENT_IMAGE } from '../constants/interests';
import { formatDate, isDeadlinePassed } from '../utils/formatters';
import StatusBadge from './StatusBadge';

export default function EventCard({ event, showMatchBadge = true, onQuickRegister, registeringId }) {
  const availableSeats =
    typeof event.availableSeats === 'number'
      ? event.availableSeats
      : Math.max(0, (event.capacity || 0) - (event.confirmedCount || 0));

  const deadlineClosed = isDeadlinePassed(event.registrationDeadline);
  const isFull = availableSeats === 0;
  const myReg = event.myRegistration;

  const matchBadgeColor =
    event.matchPercentage >= 75
      ? 'bg-emerald-600 text-white'
      : event.matchPercentage >= 40
        ? 'bg-teal-600 text-white'
        : 'bg-indigo-600 text-white';

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative h-44 w-full overflow-hidden bg-slate-100">
        <img
          src={event.image || FALLBACK_EVENT_IMAGE}
          alt={event.title}
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = FALLBACK_EVENT_IMAGE;
          }}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-slate-800 shadow-sm backdrop-blur">
            {event.category}
          </span>
        </div>

        {showMatchBadge && typeof event.matchPercentage === 'number' && event.matchPercentage > 0 && (
          <div
            className={`absolute right-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold shadow-sm ${matchBadgeColor}`}
          >
            <Sparkles className="h-3 w-3" />
            {event.matchPercentage}% Match
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2 flex items-start justify-between gap-2">
          <Link
            to={`/events/${event._id}`}
            className="line-clamp-2 text-lg font-bold text-slate-900 transition hover:text-indigo-600"
          >
            {event.title}
          </Link>
        </div>

        <p className="mb-4 line-clamp-2 text-sm text-slate-600">{event.description}</p>

        {/* Interest tags */}
        {event.interestTags && event.interestTags.length > 0 && (
          <div className="mb-4 flex flex-wrap gap-1.5">
            {event.interestTags.map((tag) => {
              const isMatched = event.matchedTags?.includes(tag);
              return (
                <span
                  key={tag}
                  className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                    isMatched
                      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {tag}
                </span>
              );
            })}
          </div>
        )}

        <div className="mt-auto space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 text-indigo-500" />
            <span className="font-medium">{formatDate(event.date)}</span>
            <Clock className="ml-2 h-3.5 w-3.5 text-indigo-500" />
            <span>{event.time}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 text-indigo-500" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-indigo-500" />
              {deadlineClosed ? (
                <span className="font-semibold text-rose-600">Registration Closed</span>
              ) : isFull ? (
                <span className="font-semibold text-amber-600">
                  Full • Waitlist ({event.waitlistedCount || 0} waiting)
                </span>
              ) : (
                <span className="font-semibold text-emerald-700">
                  {availableSeats} / {event.capacity} seats left
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 pt-1">
          {myReg ? (
            <StatusBadge status={myReg.status} waitlistPosition={myReg.waitlistPosition} />
          ) : (
            <span className="text-[11px] text-slate-400">
              Deadline: {formatDate(event.registrationDeadline)}
            </span>
          )}

          <div className="flex items-center gap-2">
            {onQuickRegister && !myReg && !deadlineClosed && (
              <button
                type="button"
                disabled={registeringId === event._id}
                onClick={() => onQuickRegister(event._id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition disabled:opacity-60 ${
                  isFull
                    ? 'bg-amber-500 hover:bg-amber-600'
                    : 'bg-indigo-600 hover:bg-indigo-700'
                }`}
              >
                {registeringId === event._id
                  ? 'Saving...'
                  : isFull
                    ? 'Join Waitlist'
                    : 'Register'}
              </button>
            )}
            <Link
              to={`/events/${event._id}`}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Details
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
