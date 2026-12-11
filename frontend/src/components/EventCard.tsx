import { Calendar, MapPin, Tag, Users } from 'lucide-react';
import type { EventItem } from '../types';
import { formatCurrency, formatEventDateTime } from '../utils/formatters';

interface EventCardProps {
  event: EventItem;
  onBookClick: (event: EventItem) => void;
}

const CATEGORY_THEME: Record<
  string,
  { badge: string; accentBar: string }
> = {
  concert: {
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
    accentBar: 'from-rose-500 to-amber-500'
  },
  conference: {
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    accentBar: 'from-indigo-600 to-violet-500'
  },
  sports: {
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    accentBar: 'from-emerald-500 to-teal-500'
  },
  theatre: {
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    accentBar: 'from-amber-500 to-orange-500'
  }
};

export function EventCard({ event, onBookClick }: EventCardProps) {
  const hasStarted = new Date(event.dateTime) <= new Date();
  const isSoldOut = event.seatsAvailable <= 0;
  const isDisabled = hasStarted || isSoldOut;

  const theme = CATEGORY_THEME[event.category.toLowerCase()] || {
    badge: 'bg-stone-100 text-stone-700 border-stone-200',
    accentBar: 'from-stone-500 to-stone-700'
  };

  const formattedDate = formatEventDateTime(event.dateTime);

  const buttonLabel = hasStarted
    ? 'Event Started'
    : isSoldOut
      ? 'Sold Out'
      : 'Book';

  return (
    <article className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-lg">
      <div className={`h-1.5 w-full bg-gradient-to-r ${theme.accentBar}`} />

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${theme.badge}`}
            >
              <Tag className="h-3 w-3" />
              {event.category}
            </span>
            <span className="rounded-md border border-stone-200 bg-stone-50 px-2 py-0.5 font-mono text-[11px] font-medium text-stone-500">
              {event.eventCode}
            </span>
          </div>

          <h3 className="mt-3 text-lg font-bold leading-snug text-stone-900 group-hover:text-rose-700">
            {event.name}
          </h3>

          <div className="mt-3.5 space-y-2 text-sm text-stone-600">
            <p className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-rose-500" />
              <span>{event.venue}</span>
            </p>
            <p className="flex items-center gap-2">
              <Calendar className="h-4 w-4 shrink-0 text-amber-600" />
              <span>{formattedDate}</span>
            </p>
            <p className="flex items-center gap-2">
              <Users className="h-4 w-4 shrink-0 text-indigo-600" />
              <span
                className={
                  isSoldOut
                    ? 'font-semibold text-rose-600'
                    : event.seatsAvailable <= 20
                      ? 'font-semibold text-amber-700'
                      : 'font-medium text-emerald-700'
                }
              >
                {isSoldOut ? '0 seats left' : `${event.seatsAvailable} seats left`}
              </span>
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-dashed border-stone-200 pt-4">
          <div>
            <span className="block text-[11px] font-medium uppercase tracking-wider text-stone-400">
              Entry Pass
            </span>
            <span className="text-xl font-extrabold text-stone-900">
              {formatCurrency(event.ticketPrice)}
            </span>
          </div>

          <button
            type="button"
            disabled={isDisabled}
            onClick={() => onBookClick(event)}
            className={`rounded-xl px-5 py-2.5 text-sm font-bold transition ${
              isDisabled
                ? 'cursor-not-allowed border border-stone-200 bg-stone-100 text-stone-400'
                : 'bg-rose-600 text-white shadow-md shadow-rose-600/20 hover:bg-rose-700'
            }`}
          >
            {buttonLabel}
          </button>
        </div>
      </div>
    </article>
  );
}
