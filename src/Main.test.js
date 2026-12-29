import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter, useLocation } from 'react-router-dom';
import Main from './Main';

// Meet The Team downloads its sheet; tests stay off the network
jest.mock('papaparse', () => ({ parse: jest.fn() }));

beforeEach(() => {
    window.scrollTo = jest.fn();
});

function Path() {
    return <output data-testid="path">{useLocation().pathname}</output>;
}

const renderAt = (path) => render(
    <MemoryRouter initialEntries={[path]}>
        <Main />
        <Path />
    </MemoryRouter>
);

test.each([
    '/', '/meettheteam', '/contactus', '/resources', '/events', '/dinnerdance', '/articles', '/merch', '/puzzles',
])('renders %s', (path) => {
    renderAt(path);
    expect(screen.queryByText('Page not found')).not.toBeInTheDocument();
});

test.each([
    ['/aboutus', '/'],
    ['/academics', '/resources'],
    ['/eventsandmentorship', '/events'],
    ['/dinnerdance2t3', '/dinnerdance'],
])('redirects %s to %s', (from, to) => {
    renderAt(from);
    expect(screen.getByTestId('path').textContent).toBe(to);
});

test('shows Page not found for an unknown path', () => {
    renderAt('/nope');
    expect(screen.getByText('Page not found')).toBeInTheDocument();
});

test('the Club menu opens, and closes on Escape, a click away or a chosen link', () => {
    renderAt('/');
    const club = screen.getByRole('button', { name: 'Club' });
    const expanded = () => club.getAttribute('aria-expanded');

    fireEvent.click(club);
    expect(expanded()).toBe('true');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(expanded()).toBe('false');

    fireEvent.click(club);
    fireEvent.pointerDown(document.body);
    expect(expanded()).toBe('false');

    fireEvent.click(club);
    // the first match is the desktop menu; the phone menu comes after it
    fireEvent.click(screen.getAllByRole('link', { name: 'Articles' })[0]);
    expect(expanded()).toBe('false');
    expect(screen.getByTestId('path').textContent).toBe('/articles');
});
