import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import SongRequest from './SongRequest';
import callWithRetry from '../lib/retry';

jest.mock('../lib/retry', () => ({ __esModule: true, default: jest.fn() }));
let mockId = 0;
jest.mock('../lib/uuid', () => ({ __esModule: true, default: () => `id-${(mockId += 1)}` }));
jest.mock('./checkout/Captcha', () => ({
  __esModule: true,
  default: ({ onAnswer, onFail }) => (
    <>
      <button type="button" onClick={() => onAnswer('human')}>tick</button>
      <button type="button" onClick={() => onFail(true)}>block</button>
    </>
  ),
}));

const press = (name) => fireEvent.click(screen.getByRole('button', { name }));
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const sentToken = (call) => callWithRetry.mock.calls[call][1].token;

beforeEach(() => {
  callWithRetry.mockReset();
  render(<SongRequest />);
  expect(screen.queryByText('tick')).not.toBeInTheDocument();
  press('Request a song');
  type('Song name', 'September');
  type('Artist', 'Earth, Wind & Fire');
});

test('sends the song, says thanks and takes another', async () => {
  callWithRetry.mockResolvedValue({ ok: true });
  press('tick');
  press('Send request');
  expect(await screen.findByText('We got "September".')).toBeInTheDocument();
  expect(callWithRetry).toHaveBeenCalledWith('song', { song: 'September', artist: 'Earth, Wind & Fire', token: expect.any(String), captcha: 'human' });
  press('Request another');
  expect(screen.getByLabelText('Song name')).toHaveValue('');
});

test('asks for the security check before sending', () => {
  press('Send request');
  expect(screen.getByRole('alert')).toHaveTextContent('Complete the security check first.');
  expect(callWithRetry).not.toHaveBeenCalled();
});

test('keeps the words after a failure, and the token only while they are the same', async () => {
  callWithRetry.mockResolvedValue({ ok: false, reason: 'busy', message: 'x' });
  const send = async () => {
    press('tick');
    press('Send request');
    expect(await screen.findByRole('alert')).toHaveTextContent('We could not send your song.');
  };
  await send();
  expect(screen.getByLabelText('Song name')).toHaveValue('September');
  await send();
  expect(sentToken(1)).toBe(sentToken(0));
  type('Artist', 'Someone Else');
  await send();
  expect(sentToken(2)).not.toBe(sentToken(0));
});

test('says so when a blocker stops the security check', () => {
  press('block');
  expect(screen.getByRole('alert')).toHaveTextContent('The security check did not load.');
  expect(screen.getByRole('button', { name: 'Send request' })).toBeDisabled();
});
