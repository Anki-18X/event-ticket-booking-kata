import { Minus, Plus, X } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import type { EventItem } from '../types';
import { formatCurrency } from '../utils/formatters';
import { ErrorBanner } from './ErrorBanner';

interface BookingModalProps {
  event: EventItem;
  onClose: () => void;
  onConfirm: (eventId: number, tickets: number) => Promise<void>;
}

export function BookingModal({ event, onClose, onConfirm }: BookingModalProps) {
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalPrice = formatCurrency(event.ticketPrice * tickets);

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-2xl">
        <div className="h-1.5 w-full bg-gradient-to-r from-amber-500 via-rose-600 to-indigo-900" />
        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="rounded bg-rose-50 px-2 py-0.5 font-mono text-xs font-semibold text-rose-700">
                {event.eventCode}
              </span>
              <h2
                id="booking-modal-title"
                className="font-display mt-2 text-xl font-bold text-stone-900"
              >
                Book Tickets — {event.name}
              </h2>
              <p className="mt-1 text-sm text-stone-500">
                {event.venue} • {event.seatsAvailable} seats available
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close booking dialog"
              className="rounded-xl p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-4">
            <ErrorBanner message={error} />
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="ticket-qty"
                className="block text-xs font-bold uppercase tracking-wider text-stone-500"
              >
                Number of Tickets
              </label>
              <div className="mt-2 flex items-center gap-3">
                <button
                  type="button"
                  aria-label="Decrease tickets"
                  onClick={() => setTickets((prev) => Math.max(1, prev - 1))}
                  className="rounded-xl border border-stone-300 bg-stone-50 p-2.5 text-stone-700 hover:bg-stone-100"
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
                  className="w-24 rounded-xl border border-stone-300 bg-white px-3 py-2 text-center text-base font-bold text-stone-900 focus:border-rose-500 focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Increase tickets"
                  onClick={() =>
                    setTickets((prev) =>
                      Math.min(event.seatsAvailable, prev + 1)
                    )
                  }
                  className="rounded-xl border border-stone-300 bg-stone-50 p-2.5 text-stone-700 hover:bg-stone-100"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-dashed border-stone-300 bg-[#FAF7F2] px-4 py-3.5">
              <span className="text-sm font-medium text-stone-600">
                Total Payable
              </span>
              <span className="text-2xl font-extrabold text-emerald-700">
                {totalPrice}
              </span>
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-rose-600/25 hover:bg-rose-700 disabled:opacity-50"
              >
                {submitting ? 'Booking...' : 'Confirm Booking'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
