/* eslint-disable testing-library/no-node-access -- these tags are in the page head, out of its reach */
import fs from 'fs';
import { render } from '@testing-library/react';
import usePageInfo from './usePageInfo';

function Show({ info }) {
  usePageInfo(info);
  return null;
}

const meta = (name) => document.querySelectorAll(`meta[name="${name}"]`);

test('describes the page, and goes back to the site itself on the homepage', () => {
  const { rerender } = render(<Show info={{ title: 'Lost', description: 'Nothing here.', hidden: true }} />);
  expect(document.title).toBe('Lost | ECE Club');
  expect(meta('description')[0].content).toBe('Nothing here.');
  expect(meta('robots')[0].content).toBe('noindex');

  rerender(<Show />);
  expect(meta('description')).toHaveLength(1);
  expect(meta('robots')[0].content).toBe('index, follow');

  // The homepage says the same before and after the page has loaded.
  const html = new DOMParser().parseFromString(fs.readFileSync('public/index.html', 'utf8'), 'text/html');
  expect(document.title).toBe(html.title);
  expect(meta('description')[0].content).toBe(html.querySelector('meta[name="description"]').content);
});
