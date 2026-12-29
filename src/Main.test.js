import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter } from 'react-router-dom';
import Main from './Main';

// Meet The Team downloads its sheet; tests stay off the network
jest.mock('papaparse', () => ({ parse: jest.fn() }));

beforeEach(() => {
    window.scrollTo = jest.fn();
});

const renderAt = (path) => render(
    <MemoryRouter initialEntries={[path]}>
        <Main />
    </MemoryRouter>
);

test.each([
    '/', '/aboutus', '/meettheteam', '/academics', '/contactus', '/resources',
    '/eventsandmentorship', '/events', '/articles', '/merch',
])('renders %s', (path) => {
    renderAt(path);
    expect(screen.queryByText('Page not found')).not.toBeInTheDocument();
});

test('shows Page not found for an unknown path', () => {
    renderAt('/nope');
    expect(screen.getByText('Page not found')).toBeInTheDocument();
});
