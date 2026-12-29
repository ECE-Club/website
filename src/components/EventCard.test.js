import '@testing-library/jest-dom';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import EventCard from './EventCard';

test('shows every photo of an event', () => {
  render(<EventCard event={{ title: 'Panel', photos: '/imgs/events/a.webp, /imgs/events/b.webp' }} />);
  expect(screen.getAllByRole('img').map((photo) => photo.alt)).toEqual(['Panel, photo 1', 'Panel, photo 2']);
});

test('shows no photos when there are none', () => {
  render(<EventCard event={{ title: 'Panel', photos: '' }} />);
  expect(screen.queryByRole('img')).not.toBeInTheDocument();
});

test('opens a photo in a pop-up, moves to the next one, and closes', async () => {
  render(<EventCard event={{ title: 'Panel', photos: '/imgs/events/a.webp, /imgs/events/b.webp' }} />);
  expect(screen.queryByRole('link')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Panel, photo 2' }));
  const popup = within(screen.getByRole('dialog'));
  expect(popup.getByRole('img')).toHaveAttribute('src', '/imgs/events/b.webp');
  fireEvent.click(popup.getByText('Next'));
  expect(popup.getByRole('img')).toHaveAttribute('src', '/imgs/events/a.webp');
  fireEvent.click(popup.getByText('Close'));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
});

test('a past event keeps its details closed until asked, and an upcoming one shows them', () => {
  const event = { title: 'Panel', description: 'Six students talked', start: new Date('2026-09-30T18:00:00-04:00') };
  const { unmount } = render(<EventCard event={event} />);
  expect(screen.getByText('Six students talked')).not.toBeVisible();
  expect(screen.getByText('Details')).toBeVisible();
  unmount();
  render(<EventCard event={event} upcoming />);
  expect(screen.getByText('Six students talked')).toBeVisible();
});

test('a link to the day of a past event opens it and goes to it', () => {
  const scroll = jest.fn();
  Element.prototype.scrollIntoView = scroll;
  window.location.hash = '#2026-02-13';
  const event = (startDay) => ({ title: startDay, description: `About ${startDay}`, startDay, start: new Date(`${startDay}T18:00:00-05:00`) });
  render(<><EventCard event={event('2026-02-13')} /><EventCard event={event('2025-02-14')} /></>);
  expect(screen.getByText('About 2026-02-13')).toBeVisible();
  expect(screen.getByText('About 2025-02-14')).not.toBeVisible();
  expect(scroll).toHaveBeenCalledTimes(1);
  window.location.hash = '';
  delete Element.prototype.scrollIntoView;
});
