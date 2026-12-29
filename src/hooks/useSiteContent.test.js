import { renderHook } from '@testing-library/react';
import { useLinks } from './useSiteContent';
import useContent from './useContent';

jest.mock('../data/saved');
jest.mock('../config', () => ({ ALL_YEARS_SHEET_ID: 'all' }));
jest.mock('./useContent', () => ({ __esModule: true, default: jest.fn() }));

test('keeps the saved links when Drive fails', () => {
  useContent.mockReturnValue({ rows: [], status: 'failed' });
  const { result } = renderHook(() => useLinks());
  expect(result.current).toEqual({
    email: 'club@example.com',
    instagram: 'https://example.com/instagram',
    discord: 'https://example.com/discord',
    linktree: 'https://example.com/linktree',
  });
});

test('prefers the sheet, except for empty cells', () => {
  useContent.mockReturnValue({
    rows: [{ Name: 'Email', Value: 'new@example.com' }, { Name: 'Discord', Value: '' }],
    status: 'ready',
  });
  const { result } = renderHook(() => useLinks());
  expect(result.current.email).toBe('new@example.com');
  expect(result.current.discord).toBe('https://example.com/discord');
});
