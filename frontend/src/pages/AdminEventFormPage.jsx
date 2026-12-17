import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { eventsApi } from '../services/api';
import {
  EVENT_CATEGORIES,
  FALLBACK_EVENT_IMAGE,
  PRESET_EVENT_IMAGES,
} from '../constants/interests';
import { toInputDateTimeValue, toInputDateValue } from '../utils/formatters';
import AlertBanner from '../components/AlertBanner';
import InterestSelector from '../components/InterestSelector';
import LoadingSpinner from '../components/LoadingSpinner';

export default function AdminEventFormPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Technical',
    date: '',
    time: '10:00 AM',
    venue: '',
    capacity: 50,
    registrationDeadline: '',
    image: PRESET_EVENT_IMAGES[0].url,
  });
  const [interestTags, setInterestTags] = useState(['Artificial Intelligence', 'Workshops']);
  const [loading, setLoading] = useState(isEditing);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEditing) return;

    let active = true;
    eventsApi
      .getById(id)
      .then((res) => {
        if (!active) return;
        const ev = res.event;
        setForm({
          title: ev.title || '',
          description: ev.description || '',
          category: ev.category || 'Technical',
          date: toInputDateValue(ev.date),
          time: ev.time || '',
          venue: ev.venue || '',
          capacity: ev.capacity || 1,
          registrationDeadline: toInputDateTimeValue(ev.registrationDeadline),
          image: ev.image || '',
        });
        setInterestTags(ev.interestTags || []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, isEditing]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (Number(form.capacity) < 1) {
      setError('Capacity must be at least 1.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        capacity: Number(form.capacity),
        interestTags,
      };

      if (isEditing) {
        await eventsApi.update(id, payload);
      } else {
        await eventsApi.create(payload);
      }
      navigate('/admin/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading event form..." />;
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <Link
        to="/admin/dashboard"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Admin Dashboard
      </Link>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-extrabold text-slate-900">
          {isEditing ? 'Edit College Event' : 'Create New College Event'}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Configure event details, maximum capacity, registration deadline, and Smart Match
          interest tags.
        </p>

        <div className="my-5">
          <AlertBanner type="error" message={error} onClose={() => setError('')} />
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Event Title
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Cloud & DevOps Hands-On Workshop"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Description
            </label>
            <textarea
              rows={4}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe the agenda, speakers, prerequisites, and prizes..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              >
                {EVENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Venue
              </label>
              <input
                type="text"
                required
                value={form.venue}
                onChange={(e) => setForm({ ...form, venue: e.target.value })}
                placeholder="e.g. Seminar Hall 1, Block B"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Event Date
              </label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Event Time
              </label>
              <input
                type="text"
                required
                value={form.time}
                onChange={(e) => setForm({ ...form, time: e.target.value })}
                placeholder="e.g. 10:00 AM"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Max Capacity
              </label>
              <input
                type="number"
                min={1}
                required
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Registration Deadline
            </label>
            <input
              type="datetime-local"
              required
              value={form.registrationDeadline}
              onChange={(e) =>
                setForm({ ...form, registrationDeadline: e.target.value })
              }
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
            <InterestSelector
              label="Smart Match Interest Tags"
              selected={interestTags}
              onChange={setInterestTags}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Event Poster / Image URL
            </label>
            <input
              type="url"
              value={form.image}
              onChange={(e) => setForm({ ...form, image: e.target.value })}
              placeholder="https://..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            />

            <div className="mt-2 flex flex-wrap gap-1.5">
              {PRESET_EVENT_IMAGES.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setForm({ ...form, image: preset.url })}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {form.image && (
              <img
                src={form.image}
                alt="Poster preview"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = FALLBACK_EVENT_IMAGE;
                }}
                className="mt-3 h-40 w-full rounded-xl border border-slate-200 object-cover"
              />
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Link
              to="/admin/dashboard"
              className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {submitting
                ? 'Saving...'
                : isEditing
                  ? 'Update Event'
                  : 'Publish Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
