import { RotateCcw, Search, Sparkles } from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { EventItem, EventSearchParams } from '../types';
import { formatCurrency } from '../utils/formatters';
import { BookingModal } from './BookingModal';
import { ErrorBanner } from './ErrorBanner';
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
      `Booked ${tickets} ticket(s) — Total ${formatCurrency(res.booking.totalPrice)}`
    );
  };

  return (
    <section className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl bg-indigo-950 bg-gradient-to-r from-indigo-950 via-rose-900 to-rose-700 p-6 text-white shadow-xl sm:p-8">
        <div className="rangoli-grid pointer-events-none absolute inset-0 opacity-60" />
        <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-amber-200 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" />
              Live Across India
            </span>
            <h1 className="font-display mt-3 text-2xl font-bold sm:text-4xl">
              Upcoming Events
            </h1>
            <p className="mt-1.5 text-sm text-rose-100/90">
              Concerts, cricket clashes, theatre nights, and tech summits — book
              verified passes in ₹.
            </p>
          </div>
          <span className="inline-flex w-fit items-center rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold backdrop-blur">
            Showing {events.length} event{events.length === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      <form
        onSubmit={handleSearch}
        className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="text"
            aria-label="Search by event name"
            placeholder="Search event, artist, or match..."
            value={filters.name || ''}
            onChange={(e) => setFilters({ ...filters, name: e.target.value })}
            className="rounded-xl border border-stone-300 bg-stone-50/50 px-3.5 py-2.5 text-sm text-stone-900 placeholder-stone-400 focus:border-rose-500 focus:bg-white focus:outline-none"
          />
          <input
            type="text"
            aria-label="Filter by venue"
            placeholder="City or venue (e.g. Mumbai, BIEC)..."
            value={filters.venue || ''}
            onChange={(e) => setFilters({ ...filters, venue: e.target.value })}
            className="rounded-xl border border-stone-300 bg-stone-50/50 px-3.5 py-2.5 text-sm text-stone-900 placeholder-stone-400 focus:border-rose-500 focus:bg-white focus:outline-none"
          />
          <select
            aria-label="Filter by category"
            value={filters.category || ''}
            onChange={(e) =>
              setFilters({ ...filters, category: e.target.value })
            }
            className="rounded-xl border border-stone-300 bg-stone-50/50 px-3.5 py-2.5 text-sm text-stone-900 focus:border-rose-500 focus:bg-white focus:outline-none"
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
              placeholder="Min ₹"
              value={filters.minPrice || ''}
              onChange={(e) =>
                setFilters({ ...filters, minPrice: e.target.value })
              }
              className="w-1/2 rounded-xl border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 placeholder-stone-400 focus:border-rose-500 focus:bg-white focus:outline-none"
            />
            <input
              type="number"
              min="0"
              aria-label="Maximum price"
              placeholder="Max ₹"
              value={filters.maxPrice || ''}
              onChange={(e) =>
                setFilters({ ...filters, maxPrice: e.target.value })
              }
              className="w-1/2 rounded-xl border border-stone-300 bg-stone-50/50 px-3 py-2.5 text-sm text-stone-900 placeholder-stone-400 focus:border-rose-500 focus:bg-white focus:outline-none"
            />
          </div>
          <input
            type="datetime-local"
            aria-label="Start date"
            value={filters.startDate || ''}
            onChange={(e) =>
              setFilters({ ...filters, startDate: e.target.value })
            }
            className="rounded-xl border border-stone-300 bg-stone-50/50 px-3.5 py-2.5 text-sm text-stone-900 focus:border-rose-500 focus:bg-white focus:outline-none"
          />
          <input
            type="datetime-local"
            aria-label="End date"
            value={filters.endDate || ''}
            onChange={(e) =>
              setFilters({ ...filters, endDate: e.target.value })
            }
            className="rounded-xl border border-stone-300 bg-stone-50/50 px-3.5 py-2.5 text-sm text-stone-900 focus:border-rose-500 focus:bg-white focus:outline-none"
          />
          <div className="flex gap-2 lg:col-span-2">
            <button
              type="submit"
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-rose-600/20 transition hover:bg-rose-700"
            >
              <Search className="h-4 w-4" />
              Search & Filter
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 transition hover:bg-stone-50"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
          </div>
        </div>
      </form>

      <ErrorBanner message={error} />

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-64 animate-pulse rounded-2xl border border-stone-200 bg-white"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white/70 p-12 text-center">
          <p className="text-base font-semibold text-stone-700">
            No upcoming events match your criteria.
          </p>
          <p className="mt-1 text-sm text-stone-500">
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
