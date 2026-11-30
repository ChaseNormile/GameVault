import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthForm } from './Auth';

describe('account form', () => {
  it('validates password confirmation without calling the API', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const user = userEvent.setup();
    render(<MemoryRouter><AuthForm register authenticate={vi.fn()} /></MemoryRouter>);
    await user.type(screen.getByLabelText('Email'), 'player@example.com');
    await user.type(screen.getByLabelText(/^Password/), 'collector-password');
    await user.type(screen.getByLabelText('Confirm password'), 'different-password');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Passwords must match.');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('submits JSON with the session CSRF header and displays API errors', async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(Response.json({ headerName: 'X-CSRF-TOKEN', token: 'fixture-token' }))
      .mockResolvedValueOnce(Response.json({ message: 'Email or password is incorrect.' }, { status: 401 }));
    vi.stubGlobal('fetch', fetch);
    const user = userEvent.setup();
    const authenticate = vi.fn();
    render(<MemoryRouter><AuthForm register={false} authenticate={authenticate} /></MemoryRouter>);
    await user.type(screen.getByLabelText('Email'), 'player@example.com');
    await user.type(screen.getByLabelText('Password'), 'collector-password');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is incorrect.');
    expect(fetch.mock.calls[0][0]).toMatch(/\/api\/auth\/csrf$/);
    expect(fetch.mock.calls[1][0]).toMatch(/\/api\/auth\/login$/);
    expect(fetch.mock.calls[1][1]).toMatchObject({ method: 'POST', credentials: 'include' });
    expect(fetch.mock.calls[1][1].headers.get('X-CSRF-TOKEN')).toBe('fixture-token');
    expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({ email: 'player@example.com', password: 'collector-password' });
    expect(authenticate).not.toHaveBeenCalled();
  });
});
