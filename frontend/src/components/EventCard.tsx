import { Calendar, MapPin, Tag, Users } from 'lucide-react';
import type { EventItem } from '../types';
import { formatCurrency, formatEventDateTime } from '../utils/formatters';

interface EventCardProps {
  event: EventItem;
  onBookClick: (event: EventItem) => void;
}

const CATEGORY_STYLES: Record<string, string> = {
  concert: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/30',
  conference: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  sports: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  theatre: 'bg-amber-500/15 text-amber-300 border-amber-500/30'
};

export function EventCard({ event, onBookClick }: EventCardProps) {
  const hasStarted = new Date(event.dateTime) <= new Date();
  const isSoldOut = event.seatsAvailable <= 0;
  const isDisabled = hasStarted || isSoldOut;

  const badgeStyle =
    CATEGORY_STYLES[event.category.toLowerCase()] ||
    'bg-slate-700/40 text-slate-300 border-slate-600';

  const formattedDate = formatEventDateTime(event.dateTime);

  const buttonLabel = hasStarted
    ? 'Event Started'
    : isSoldOut
      ? 'Sold Out'
      : 'Book';

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-lg transition hover:border-slate-700">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${badgeStyle}`}
          >
            <Tag className="h-3 w-3" />
            {event.category}
          </span>
          <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-xs text-slate-400">
            {event.eventCode}
          </span>
        </div>

        <h3 className="mt-3 text-lg font-bold text-white">{event.name}</h3>

        <div className="mt-3 space-y-2 text-sm text-slate-300">
          <p className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-indigo-400" />
            <span>{event.venue}</span>
          </p>
          <p className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-indigo-400" />
            <span>{formattedDate}</span>
          </p>
          <p className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-indigo-400" />
            <span
              className={
                isSoldOut
                  ? 'font-semibold text-rose-400'
                  : event.seatsAvailable <= 20
                    ? 'font-medium text-amber-300'
                    : 'text-emerald-300'
              }
            >
              {isSoldOut ? '0 seats left' : `${event.seatsAvailable} seats left`}
            </span>
          </p>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-4">
        <div>
          <span className="block text-xs text-slate-400">Ticket Price</span>
          <span className="text-xl font-bold text-white">
            {formatCurrency(event.ticketPrice)}
          </span>
        </div>

        <button
          type="button"
          disabled={isDisabled}
          onClick={() => onBookClick(event)}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            isDisabled
              ? 'cursor-not-allowed border border-slate-700 bg-slate-800 text-slate-500'
              : 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25 hover:bg-indigo-500'
          }`}
        >
          {buttonLabel}
        </button>
      </div>
    </article>
  );
}
