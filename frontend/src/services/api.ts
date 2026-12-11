import type {
  BookingItem,
  EventItem,
  EventSearchParams,
  User
} from '../types';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export interface AuthPayload {
  token: string;
  user: User;
}

class ApiClient {
  private getHeaders(token?: string | null): HeadersInit {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    return headers;
  }

  private async request<T>(
    path: string,
    options: RequestInit = {},
    token?: string | null
  ): Promise<T> {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        ...this.getHeaders(token),
        ...(options.headers || {})
      }
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data as T;
  }

  register(payload: { name: string; email: string; password: string }) {
    return this.request<AuthPayload>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  login(payload: { email: string; password: string }) {
    return this.request<AuthPayload>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  getEvents(token: string, includePast = false) {
    const query = includePast ? '?includePast=true' : '';
    return this.request<{ events: EventItem[] }>(`/events${query}`, {}, token);
  }

  searchEvents(token: string, params: EventSearchParams) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && String(value).trim() !== '') {
        query.set(key, String(value).trim());
      }
    });
    const qs = query.toString();
    return this.request<{ events: EventItem[] }>(
      qs ? `/events/search?${qs}` : '/events',
      {},
      token
    );
  }

  createEvent(
    token: string,
    payload: {
      eventCode: string;
      name: string;
      venue: string;
      category: string;
      dateTime: string;
      ticketPrice: number;
      seatsAvailable: number;
    }
  ) {
    return this.request<{ event: EventItem }>(
      '/events',
      {
        method: 'POST',
        body: JSON.stringify(payload)
      },
      token
    );
  }

  updateEvent(
    token: string,
    id: number,
    payload: Partial<{
      eventCode: string;
      name: string;
      venue: string;
      category: string;
      dateTime: string;
      ticketPrice: number;
      seatsAvailable: number;
    }>
  ) {
    return this.request<{ event: EventItem }>(
      `/events/${id}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload)
      },
      token
    );
  }

  deleteEvent(token: string, id: number) {
    return this.request<{ message: string }>(
      `/events/${id}`,
      { method: 'DELETE' },
      token
    );
  }

  addSeats(token: string, id: number, seats: number) {
    return this.request<{ event: EventItem }>(
      `/events/${id}/add-seats`,
      {
        method: 'POST',
        body: JSON.stringify({ seats })
      },
      token
    );
  }

  bookTickets(token: string, eventId: number, tickets: number) {
    return this.request<{ booking: BookingItem; seatsAvailable: number }>(
      `/events/${eventId}/book`,
      {
        method: 'POST',
        body: JSON.stringify({ tickets })
      },
      token
    );
  }

  getMyBookings(token: string) {
    return this.request<{ bookings: BookingItem[] }>('/bookings/me', {}, token);
  }

  cancelBooking(token: string, bookingId: number) {
    return this.request<{ booking: BookingItem; seatsAvailable: number }>(
      `/bookings/${bookingId}/cancel`,
      { method: 'POST' },
      token
    );
  }
}

export const api = new ApiClient();
