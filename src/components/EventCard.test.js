import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import EventCard from './EventCard';

test('shows every photo of an event', () => {
  render(<EventCard event={{ title: 'Panel', photos: '/imgs/events/a.webp, /imgs/events/b.webp' }} />);
  expect(screen.getAllByRole('img').map((photo) => photo.alt)).toEqual(['Panel, photo 1', 'Panel, photo 2']);
});

test('shows no photos when there are none', () => {
  render(<EventCard event={{ title: 'Panel', photos: '' }} />);
  expect(screen.queryByRole('img')).not.toBeInTheDocument();
});
