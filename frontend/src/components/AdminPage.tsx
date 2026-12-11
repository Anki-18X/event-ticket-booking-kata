import { Pencil, PlusCircle, Trash2 } from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { EventItem } from '../types';
import { formatCurrency, formatEventDateTime } from '../utils/formatters';
import { ErrorBanner } from './ErrorBanner';

interface AdminPageProps {
  onNotify: (message: string) => void;
}

interface EventFormState {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: string;
  seatsAvailable: string;
}

const INITIAL_FORM: EventFormState = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  dateTime: '',
  ticketPrice: '999',
  seatsAvailable: '100'
};

function toDatetimeLocalValue(iso: string): string {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function AdminPage({ onNotify }: AdminPageProps) {
  const { token } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [form, setForm] = useState<EventFormState>(INITIAL_FORM);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [seatInputs, setSeatInputs] = useState<Record<number, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadAllEvents = useCallback(async () => {
    if (!token) return;
    try {
      const res = await api.getEvents(token, true);
      setEvents(res.events);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events');
    }
  }, [token]);

  useEffect(() => {
    loadAllEvents();
  }, [loadAllEvents]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setError(null);
    setSaving(true);
    try {
      const payload = {
        eventCode: form.eventCode.trim(),
        name: form.name.trim(),
        venue: form.venue.trim(),
        category: form.category,
        dateTime: new Date(form.dateTime).toISOString(),
        ticketPrice: Number(form.ticketPrice),
        seatsAvailable: Number(form.seatsAvailable)
      };

      if (editingId !== null) {
        const res = await api.updateEvent(token, editingId, payload);
        setEvents((prev) =>
          prev.map((ev) => (ev.id === editingId ? res.event : ev))
        );
        onNotify(`Updated event "${res.event.name}"`);
        setEditingId(null);
      } else {
        const res = await api.createEvent(token, payload);
        setEvents((prev) => [...prev, res.event]);
        onNotify(`Created event "${res.event.name}"`);
      }
      setForm(INITIAL_FORM);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save event');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (event: EventItem) => {
    setEditingId(event.id);
    setForm({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      dateTime: toDatetimeLocalValue(event.dateTime),
      ticketPrice: String(event.ticketPrice),
      seatsAvailable: String(event.seatsAvailable)
    });
    setError(null);
  };

  const handleDelete = async (id: number, name: string) => {
    if (!token) return;
    setError(null);
    try {
      await api.deleteEvent(token, id);
      setEvents((prev) => prev.filter((ev) => ev.id !== id));
      onNotify(`Deleted event "${name}"`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete event');
    }
  };

  const handleAddSeats = async (id: number) => {
    if (!token) return;
    const seats = Number(seatInputs[id] || 25);
    setError(null);
    try {
      const res = await api.addSeats(token, id, seats);
      setEvents((prev) => prev.map((ev) => (ev.id === id ? res.event : ev)));
      onNotify(`Added ${seats} seats to "${res.event.name}"`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add seats');
    }
  };

  return (
    <section className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-stone-900 sm:text-3xl">
          Admin Console
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Create, edit, or delete events and replenish seat inventory.
        </p>
      </div>

      <ErrorBanner message={error} />

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-stone-900">
            {editingId !== null ? 'Edit Event' : 'Create New Event'}
          </h2>
          {editingId !== null && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(INITIAL_FORM);
              }}
              className="text-xs font-semibold text-stone-500 hover:text-stone-900"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label
              htmlFor="evt-code"
              className="block text-xs font-semibold uppercase tracking-wider text-stone-500"
            >
              Event Code
            </label>
            <input
              id="evt-code"
              type="text"
              required
              value={form.eventCode}
              onChange={(e) => setForm({ ...form, eventCode: e.target.value })}
              placeholder="MUM-CON-2027"
              className="mt-1 w-full rounded-xl border border-stone-300 bg-stone-50/50 px-3 py-2 text-sm text-stone-900 focus:border-rose-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="evt-name"
              className="block text-xs font-semibold uppercase tracking-wider text-stone-500"
            >
              Event Name
            </label>
            <input
              id="evt-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Sufi & Indie Fusion Night"
              className="mt-1 w-full rounded-xl border border-stone-300 bg-stone-50/50 px-3 py-2 text-sm text-stone-900 focus:border-rose-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="evt-venue"
              className="block text-xs font-semibold uppercase tracking-wider text-stone-500"
            >
              Venue
            </label>
            <input
              id="evt-venue"
              type="text"
              required
              value={form.venue}
              onChange={(e) => setForm({ ...form, venue: e.target.value })}
              placeholder="NCPA Mumbai"
              className="mt-1 w-full rounded-xl border border-stone-300 bg-stone-50/50 px-3 py-2 text-sm text-stone-900 focus:border-rose-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="evt-category"
              className="block text-xs font-semibold uppercase tracking-wider text-stone-500"
            >
              Category
            </label>
            <select
              id="evt-category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="mt-1 w-full rounded-xl border border-stone-300 bg-stone-50/50 px-3 py-2 text-sm text-stone-900 focus:border-rose-500 focus:bg-white focus:outline-none"
            >
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="evt-datetime"
              className="block text-xs font-semibold uppercase tracking-wider text-stone-500"
            >
              Date & Time
            </label>
            <input
              id="evt-datetime"
              type="datetime-local"
              required
              value={form.dateTime}
              onChange={(e) => setForm({ ...form, dateTime: e.target.value })}
              className="mt-1 w-full rounded-xl border border-stone-300 bg-stone-50/50 px-3 py-2 text-sm text-stone-900 focus:border-rose-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="evt-price"
                className="block text-xs font-semibold uppercase tracking-wider text-stone-500"
              >
                Ticket Price (₹)
              </label>
              <input
                id="evt-price"
                type="number"
                min="0"
                step="0.01"
                required
                value={form.ticketPrice}
                onChange={(e) =>
                  setForm({ ...form, ticketPrice: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-stone-300 bg-stone-50/50 px-3 py-2 text-sm text-stone-900 focus:border-rose-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="evt-seats"
                className="block text-xs font-semibold uppercase tracking-wider text-stone-500"
              >
                Initial Seats
              </label>
              <input
                id="evt-seats"
                type="number"
                min="0"
                required
                value={form.seatsAvailable}
                onChange={(e) =>
                  setForm({ ...form, seatsAvailable: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-stone-300 bg-stone-50/50 px-3 py-2 text-sm text-stone-900 focus:border-rose-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-rose-600/20 hover:bg-rose-700 disabled:opacity-50"
          >
            <PlusCircle className="h-4 w-4" />
            {saving
              ? 'Saving...'
              : editingId !== null
                ? 'Save Changes'
                : 'Create Event'}
          </button>
        </div>
      </form>

      <div className="space-y-3">
        <h2 className="text-lg font-bold text-stone-900">Manage Events</h2>
        {events.length === 0 ? (
          <p className="text-sm text-stone-500">No events found.</p>
        ) : (
          <div className="space-y-3">
            {events.map((event) => (
              <div
                key={event.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded border border-stone-200 bg-stone-50 px-2 py-0.5 font-mono text-xs text-stone-500">
                      {event.eventCode}
                    </span>
                    <span className="text-xs font-semibold capitalize text-rose-600">
                      {event.category}
                    </span>
                  </div>
                  <h3 className="mt-1 font-bold text-stone-900">{event.name}</h3>
                  <p className="text-xs text-stone-500">
                    {event.venue} • {formatEventDateTime(event.dateTime)} •{' '}
                    {formatCurrency(event.ticketPrice)} •{' '}
                    <strong className="text-emerald-700">
                      {event.seatsAvailable} seats
                    </strong>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 p-1">
                    <input
                      type="number"
                      min="1"
                      aria-label={`Seats to add for ${event.name}`}
                      value={seatInputs[event.id] ?? '25'}
                      onChange={(e) =>
                        setSeatInputs({
                          ...seatInputs,
                          [event.id]: e.target.value
                        })
                      }
                      className="w-16 bg-transparent px-2 py-1 text-center text-xs font-semibold text-stone-900 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddSeats(event.id)}
                      className="rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800 hover:bg-emerald-200"
                    >
                      + Add Seats
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleEdit(event)}
                    className="inline-flex items-center gap-1 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(event.id, event.name)}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
