import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App.jsx';
import { api } from '../services/api.js';

vi.mock('../services/api.js', () => ({
  setCsrfToken: vi.fn(),
  api: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    interceptors: {
      request: { use: vi.fn() },
    },
  },
}));

vi.mock('socket.io-client', () => ({
  io: vi.fn(() => ({
    on: vi.fn(),
    disconnect: vi.fn(),
  })),
}));

describe('FoodLoop React Client', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.pushState({}, '', '/');
    api.get.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.reject(new Error('Unauthenticated'));
      }
      if (url === '/donations') {
        return Promise.resolve({
          data: {
            data: {
              items: [],
              pagination: { page: 1, totalPages: 1, total: 0 },
            },
          },
        });
      }
      return Promise.resolve({ data: { data: {} } });
    });
  });

  it('renders the landing page with FoodLoop tagline and navigation', async () => {
    render(<App />);
    expect(
      await screen.findByText(/Connect surplus food with communities that need it most/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/Important Food Safety Disclaimer/i)).toBeInTheDocument();
  });

  it('shows login validation error when credentials fail', async () => {
    const user = userEvent.setup();
    api.post.mockRejectedValueOnce({
      response: { data: { error: { message: 'Invalid email or password.' } } },
    });

    window.history.pushState({}, '', '/login');
    render(<App />);

    const emailInput = await screen.findByLabelText(/Email Address/i);
    const passwordInput = screen.getByLabelText(/Password/i);
    await user.type(emailInput, 'test@foodloop.org');
    await user.type(passwordInput, 'WrongPass1');
    await user.click(screen.getByRole('button', { name: /Sign In/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password.');
  });

  it('renders registration role choices without admin option', async () => {
    window.history.pushState({}, '', '/register');
    render(<App />);

    const roleSelect = await screen.findByLabelText(/Account Role/i);
    const options = Array.from(roleSelect.querySelectorAll('option')).map((o) => o.value);
    expect(options).toEqual(['donor', 'ngo', 'volunteer']);
    expect(options).not.toContain('admin');
  });

  it('displays empty state on browse donations page when no listings match', async () => {
    window.history.pushState({}, '', '/donations');
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/No donations match your filters/i)).toBeInTheDocument();
    });
  });

  it('renders 404 page for unknown routes', async () => {
    window.history.pushState({}, '', '/non-existent-route');
    render(<App />);

    expect(await screen.findByText(/Page not found/i)).toBeInTheDocument();
  });
});
