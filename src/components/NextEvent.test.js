import '@testing-library/jest-dom';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import NextEvent from './NextEvent';

jest.mock('../data/saved');

const renderOn = (date) => {
  jest.useFakeTimers().setSystemTime(new Date(date));
  return render(<MemoryRouter><NextEvent /></MemoryRouter>).container;
};

afterEach(() => jest.useRealTimers());

test('shows the next event and its date', () => {
  expect(renderOn('2027-01-15T12:00:00-05:00')).toHaveTextContent('Next danceFriday, February 12, 2027');
});

test('says so when no event is coming up', () => {
  expect(renderOn('2027-02-13T12:00:00-05:00')).toHaveTextContent('Nothing scheduled right now');
});
