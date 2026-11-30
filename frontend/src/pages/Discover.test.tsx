import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { Discover } from './Discover';

it('offers a retry and displays catalog results with platform filtering', async () => {
  const fetch = vi.fn()
    .mockResolvedValueOnce(Response.json({ message: 'Catalog offline.' }, { status: 502 }))
    .mockResolvedValueOnce(Response.json([
      { id: 1, name: 'Test Quest', platforms: ['PC'], genres: ['RPG'], coverUrl: null, firstReleaseDate: null },
      { id: 2, name: 'Test Quest II', platforms: ['Switch'], genres: ['Action'], coverUrl: null, firstReleaseDate: null },
    ]));
  vi.stubGlobal('fetch', fetch);
  const user = userEvent.setup();
  render(<MemoryRouter initialEntries={['/discover?q=Test+Quest']}><Discover open={vi.fn()} /></MemoryRouter>);
  expect(await screen.findByRole('alert')).toHaveTextContent('Catalog offline.');
  await user.click(screen.getByRole('button', { name: 'Retry' }));
  expect(await screen.findByRole('link', { name: /^Test Quest$/ })).toBeVisible();
  expect(fetch.mock.calls[1][0]).toContain('q=Test+Quest');
  await user.selectOptions(screen.getByLabelText('Platform'), 'PC');
  expect(screen.queryByRole('link', { name: /^Test Quest II$/ })).not.toBeInTheDocument();
});
