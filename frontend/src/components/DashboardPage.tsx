import { RotateCcw, Search } from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { EventItem, EventSearchParams } from '../types';
import { BookingModal } from './BookingModal';
import { EventCard } from './EventCard';

interface DashboardPageProps {
  onNotify: (message: string) => void;
}

const EMPTY_FILTERS: EventSearchParams = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: ''
};

export function DashboardPage({ onNotify }: DashboardPageProps) {
  const { token } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<EventSearchParams>(EMPTY_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const loadEvents = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.getEvents(token);
      setEvents(res.events);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.searchEvents(token, filters);
      setEvents(res.events);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    setFilters(EMPTY_FILTERS);
    await loadEvents();
  };

  const handleConfirmBooking = async (eventId: number, tickets: number) => {
    if (!token) return;
    const res = await api.bookTickets(token, eventId, tickets);
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === eventId ? { ...ev, seatsAvailable: res.seatsAvailable } : ev
      )
    );
    setSelectedEvent(null);
    onNotify(
      `Booked ${tickets} ticket(s) — Total $${res.booking.totalPrice.toFixed(2)}`
    );
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">
            Upcoming Events
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Discover live experiences and reserve seats in real time.
          </p>
        </div>
        <span className="text-xs font-medium text-slate-400">
          Showing {events.length} event{events.length === 1 ? '' : 's'}
        </span>
      </div>

      <form
        onSubmit={handleSearch}
        className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 shadow-lg"
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="text"
            aria-label="Search by event name"
            placeholder="Search event name..."
            value={filters.name || ''}
            onChange={(e) => setFilters({ ...filters, name: e.target.value })}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />
          <input
            type="text"
            aria-label="Filter by venue"
            placeholder="Filter by venue..."
            value={filters.venue || ''}
            onChange={(e) => setFilters({ ...filters, venue: e.target.value })}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />
          <select
            aria-label="Filter by category"
            value={filters.category || ''}
            onChange={(e) =>
              setFilters({ ...filters, category: e.target.value })
            }
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          >
            <option value="">All Categories</option>
            <option value="concert">Concert</option>
            <option value="conference">Conference</option>
            <option value="sports">Sports</option>
            <option value="theatre">Theatre</option>
          </select>
          <div className="flex gap-2">
            <input
              type="number"
              min="0"
              aria-label="Minimum price"
              placeholder="Min $"
              value={filters.minPrice || ''}
              onChange={(e) =>
                setFilters({ ...filters, minPrice: e.target.value })
              }
              className="w-1/2 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
            <input
              type="number"
              min="0"
              aria-label="Maximum price"
              placeholder="Max $"
              value={filters.maxPrice || ''}
              onChange={(e) =>
                setFilters({ ...filters, maxPrice: e.target.value })
              }
              className="w-1/2 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <input
            type="datetime-local"
            aria-label="Start date"
            value={filters.startDate || ''}
            onChange={(e) =>
              setFilters({ ...filters, startDate: e.target.value })
            }
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          />
          <input
            type="datetime-local"
            aria-label="End date"
            value={filters.endDate || ''}
            onChange={(e) =>
              setFilters({ ...filters, endDate: e.target.value })
            }
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          />
          <div className="flex gap-2 lg:col-span-2">
            <button
              type="submit"
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500"
            >
              <Search className="h-4 w-4" />
              Search & Filter
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
          </div>
        </div>
      </form>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-64 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/50"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-12 text-center">
          <p className="text-base font-medium text-slate-300">
            No upcoming events match your criteria.
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing your filters or check back later.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onBookClick={setSelectedEvent}
            />
          ))}
        </div>
      )}

      {selectedEvent && (
        <BookingModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onConfirm={handleConfirmBooking}
        />
      )}
    </section>
  );
}
