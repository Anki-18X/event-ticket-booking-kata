import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';

const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const pastDate = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

function mockFetchSequence(
  responses: Array<{ ok?: boolean; status?: number; body: unknown }>
) {
  const fetchMock = vi.fn();
  for (const item of responses) {
    fetchMock.mockResolvedValueOnce({
      ok: item.ok ?? true,
      status: item.status ?? 200,
      json: async () => item.body
    });
  }
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('StagePass Frontend SPA', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.history.pushState({}, '', '/');
  });

  it('renders login form for unauthenticated users and registers a new user', async () => {
    const user = userEvent.setup();
    const fetchMock = mockFetchSequence([
      {
        status: 201,
        body: {
          token: 'jwt-token-123',
          user: {
            id: 1,
            name: 'Alice',
            email: 'alice@example.com',
            role: 'user',
            createdAt: futureDate
          }
        }
      },
      {
        body: { events: [] }
      }
    ]);

    render(<App />);

    expect(screen.getByRole('heading', { name: /sign in/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /create an account/i }));
    await user.type(screen.getByLabelText(/full name/i), 'Alice');
    await user.type(screen.getByLabelText(/email address/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/password/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /upcoming events/i })
      ).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/auth/register'),
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('displays upcoming events, disables Book on sold-out/started events, and books tickets', async () => {
    const user = userEvent.setup();
    localStorage.setItem('stagepass_token', 'user-jwt');
    localStorage.setItem(
      'stagepass_user',
      JSON.stringify({
        id: 2,
        name: 'Alex',
        email: 'alex@example.com',
        role: 'user',
        createdAt: futureDate
      })
    );

    const fetchMock = mockFetchSequence([
      {
        body: {
          events: [
            {
              id: 10,
              eventCode: 'CON-10',
              name: 'Symphony Live',
              venue: 'Grand Hall',
              category: 'concert',
              dateTime: futureDate,
              ticketPrice: 50,
              seatsAvailable: 8,
              createdAt: futureDate,
              updatedAt: futureDate
            },
            {
              id: 11,
              eventCode: 'CON-11',
              name: 'Sold Out Show',
              venue: 'Club Zero',
              category: 'concert',
              dateTime: futureDate,
              ticketPrice: 40,
              seatsAvailable: 0,
              createdAt: futureDate,
              updatedAt: futureDate
            },
            {
              id: 12,
              eventCode: 'PAST-12',
              name: 'Started Show',
              venue: 'Old Stage',
              category: 'theatre',
              dateTime: pastDate,
              ticketPrice: 30,
              seatsAvailable: 12,
              createdAt: pastDate,
              updatedAt: pastDate
            }
          ]
        }
      },
      {
        status: 201,
        body: {
          booking: {
            id: 100,
            userId: 2,
            eventId: 10,
            tickets: 2,
            totalPrice: 100,
            bookedAt: futureDate,
            status: 'confirmed'
          },
          seatsAvailable: 6
        }
      }
    ]);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Symphony Live')).toBeInTheDocument();
    });
    expect(screen.getByText(/₹50/)).toBeInTheDocument();

    const bookButtons = screen.getAllByRole('button', {
      name: /^(book|sold out|event started)$/i
    });
    expect(bookButtons[0]).toBeEnabled();
    expect(bookButtons[1]).toBeDisabled();
    expect(bookButtons[2]).toBeDisabled();

    await user.click(bookButtons[0]);
    const qtyInput = screen.getByLabelText(/number of tickets/i);
    await user.clear(qtyInput);
    await user.type(qtyInput, '2');
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/events/10/book'),
        expect.objectContaining({ method: 'POST' })
      );
    });
    expect(screen.getByText(/6 seats left/i)).toBeInTheDocument();
  });

  it('lists My Bookings and allows cancelling an active upcoming booking', async () => {
    const user = userEvent.setup();
    localStorage.setItem('stagepass_token', 'user-jwt');
    localStorage.setItem(
      'stagepass_user',
      JSON.stringify({
        id: 2,
        name: 'Alex',
        email: 'alex@example.com',
        role: 'user',
        createdAt: futureDate
      })
    );

    const fetchMock = mockFetchSequence([
      { body: { events: [] } },
      {
        body: {
          bookings: [
            {
              id: 55,
              userId: 2,
              eventId: 10,
              tickets: 2,
              totalPrice: 100,
              bookedAt: futureDate,
              status: 'confirmed',
              eventCode: 'CON-10',
              eventName: 'Symphony Live',
              venue: 'Grand Hall',
              category: 'concert',
              eventDateTime: futureDate,
              ticketPrice: 50
            },
            {
              id: 56,
              userId: 2,
              eventId: 11,
              tickets: 1,
              totalPrice: 40,
              bookedAt: futureDate,
              status: 'cancelled',
              eventCode: 'CON-11',
              eventName: 'Cancelled Show',
              venue: 'Club',
              category: 'concert',
              eventDateTime: futureDate,
              ticketPrice: 40
            }
          ]
        }
      },
      {
        body: {
          booking: {
            id: 55,
            userId: 2,
            eventId: 10,
            tickets: 2,
            totalPrice: 100,
            bookedAt: futureDate,
            status: 'cancelled'
          },
          seatsAvailable: 10
        }
      }
    ]);

    render(<App />);

    await user.click(screen.getByRole('button', { name: /my bookings/i }));

    await waitFor(() => {
      expect(screen.getByText('Symphony Live')).toBeInTheDocument();
    });
    expect(screen.getByText(/₹100/)).toBeInTheDocument();

    const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1);

    await user.click(cancelButtons[0]);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/bookings/55/cancel'),
        expect.objectContaining({ method: 'POST' })
      );
    });
  });

  it('shows Admin Console for admins to create events and add seats', async () => {
    const user = userEvent.setup();
    localStorage.setItem('stagepass_token', 'admin-jwt');
    localStorage.setItem(
      'stagepass_user',
      JSON.stringify({
        id: 1,
        name: 'Admin',
        email: 'admin@example.com',
        role: 'admin',
        createdAt: futureDate
      })
    );

    const fetchMock = mockFetchSequence([
      { body: { events: [] } },
      { body: { events: [] } },
      {
        status: 201,
        body: {
          event: {
            id: 21,
            eventCode: 'ADM-1',
            name: 'Tech Expo',
            venue: 'Hall Z',
            category: 'conference',
            dateTime: futureDate,
            ticketPrice: 150,
            seatsAvailable: 100,
            createdAt: futureDate,
            updatedAt: futureDate
          }
        }
      }
    ]);

    render(<App />);

    await user.click(screen.getByRole('button', { name: /admin console/i }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /create new event/i })).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/event code/i), 'ADM-1');
    await user.type(screen.getByLabelText(/event name/i), 'Tech Expo');
    await user.type(screen.getByLabelText(/venue/i), 'Hall Z');
    await user.selectOptions(screen.getByLabelText(/category/i), 'conference');
    await user.type(screen.getByLabelText(/date & time/i), '2027-06-15T18:00');
    await user.clear(screen.getByLabelText(/ticket price/i));
    await user.type(screen.getByLabelText(/ticket price/i), '150');
    await user.clear(screen.getByLabelText(/initial seats/i));
    await user.type(screen.getByLabelText(/initial seats/i), '100');
    await user.click(screen.getByRole('button', { name: /create event/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/events'),
        expect.objectContaining({ method: 'POST' })
      );
    });
    expect(screen.getByText('Tech Expo')).toBeInTheDocument();
  });

  it('searches and filters upcoming events by name and category', async () => {
    const user = userEvent.setup();
    localStorage.setItem('stagepass_token', 'user-jwt');
    localStorage.setItem(
      'stagepass_user',
      JSON.stringify({
        id: 2,
        name: 'Alex',
        email: 'alex@example.com',
        role: 'user',
        createdAt: futureDate
      })
    );

    const fetchMock = mockFetchSequence([
      { body: { events: [] } },
      {
        body: {
          events: [
            {
              id: 30,
              eventCode: 'CONF-30',
              name: 'React Summit',
              venue: 'Tech Center',
              category: 'conference',
              dateTime: futureDate,
              ticketPrice: 99,
              seatsAvailable: 40,
              createdAt: futureDate,
              updatedAt: futureDate
            }
          ]
        }
      }
    ]);

    render(<App />);

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /upcoming events/i })
      ).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/search by event name/i), 'React');
    await user.selectOptions(
      screen.getByLabelText(/filter by category/i),
      'conference'
    );
    await user.click(screen.getByRole('button', { name: /search & filter/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/events/search?name=React&category=conference'),
        expect.anything()
      );
    });
    expect(screen.getByText('React Summit')).toBeInTheDocument();
  });
});
