import fs from 'fs';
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

const PAGES = [
    ['/', /^ECE Club \| University of Toronto$/],
    ['/meettheteam', /^Meet the Team \| ECE Club$/],
    ['/contactus', /^Contact Us \| ECE Club$/],
    ['/resources', /^Resources \| ECE Club$/],
    ['/events', /^Events \| ECE Club$/],
    ['/dinnerdance', /^ECE Dinner Dance.* \| ECE Club$/],
    ['/ironring', /^ECE Iron Ring After Party.* \| ECE Club$/],
    ['/articles', /^Articles \| ECE Club$/],
    ['/lockers', /^ECE Lockers \| ECE Club$/],
    ['/merch', /^Merch \| ECE Club$/],
    ['/puzzles', /^Daily Puzzles \| ECE Club$/],
    ['/terminal', /^Terminal \| ECE Club$/],
];

test.each(PAGES)('renders %s with its own title', (path, title) => {
    renderAt(path);
    expect(screen.queryByText('Page not found')).not.toBeInTheDocument();
    expect(document.title).toMatch(title);
});

test('the sitemap lists every page', () => {
    const listed = [...fs.readFileSync('public/sitemap.xml', 'utf8').matchAll(/<loc>https:\/\/ece\.skule\.ca(.*?)<\/loc>/g)];
    expect(listed.map(([, path]) => path).sort()).toEqual(PAGES.map(([path]) => path).sort());
});

test.each([
    ['/index.html', '/'],
    ['/aboutus', '/'],
    ['/academics', '/resources'],
    ['/eventsandmentorship', '/events'],
    ['/dinnerdance2t3', '/dinnerdance'],
])('redirects %s to %s', (from, to) => {
    renderAt(from);
    expect(screen.getByTestId('path').textContent).toBe(to);
});

test('says so after the checkout ran out of time', () => {
    render(<MemoryRouter initialEntries={[{ pathname: '/dinnerdance', state: { timeUp: 8 } }]}><Main /></MemoryRouter>);
    expect(screen.getByRole('alert')).toHaveTextContent('Your 8 minutes ran out, so nothing was ordered.');
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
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

test.each([
    ['/buy/dance', 'Tickets and merch'],
    ['/order', 'Your order'],
    ['/ticket', 'Your ticket'],
])('%s has its own header and is hidden from search engines', async (path, title) => {
    window.fetch = jest.fn(() => new Promise(() => {}));
    Object.defineProperty(window, 'crypto', { configurable: true, value: { randomUUID: () => 'token' } });
    renderAt(path);
    expect(screen.queryByText('Page not found')).not.toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Main' })).not.toBeInTheDocument();
    expect(document.title).toBe(`${title} | ECE Club`);
    expect(document.querySelector('meta[name="robots"]').content).toBe('noindex');
});
