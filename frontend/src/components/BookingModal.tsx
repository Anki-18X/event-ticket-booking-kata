import { Minus, Plus, X } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import type { EventItem } from '../types';

interface BookingModalProps {
  event: EventItem;
  onClose: () => void;
  onConfirm: (eventId: number, tickets: number) => Promise<void>;
}

export function BookingModal({ event, onClose, onConfirm }: BookingModalProps) {
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalPrice = (event.ticketPrice * tickets).toFixed(2);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onConfirm(event.id, tickets);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="font-mono text-xs text-indigo-400">
              {event.eventCode}
            </span>
            <h2
              id="booking-modal-title"
              className="mt-1 text-xl font-bold text-white"
            >
              Book Tickets — {event.name}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {event.venue} • {event.seatsAvailable} seats available
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-sm text-rose-300"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="ticket-qty"
              className="block text-xs font-medium uppercase tracking-wider text-slate-400"
            >
              Number of Tickets
            </label>
            <div className="mt-2 flex items-center gap-3">
              <button
                type="button"
                aria-label="Decrease tickets"
                onClick={() => setTickets((prev) => Math.max(1, prev - 1))}
                className="rounded-lg border border-slate-700 bg-slate-950 p-2 text-slate-300 hover:bg-slate-800"
              >
                <Minus className="h-4 w-4" />
              </button>
              <input
                id="ticket-qty"
                type="number"
                min={1}
                max={event.seatsAvailable}
                value={tickets}
                onChange={(e) => setTickets(Number(e.target.value))}
                className="w-24 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-center text-base font-semibold text-white focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="button"
                aria-label="Increase tickets"
                onClick={() =>
                  setTickets((prev) => Math.min(event.seatsAvailable, prev + 1))
                }
                className="rounded-lg border border-slate-700 bg-slate-950 p-2 text-slate-300 hover:bg-slate-800"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-3">
            <span className="text-sm text-slate-400">Total Amount</span>
            <span className="text-xl font-bold text-emerald-400">
              ${totalPrice}
            </span>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500 disabled:opacity-50"
            >
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
