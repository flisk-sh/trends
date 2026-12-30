// The microphone of the search box (flisk-sh/flisk-inference ADR 0010): the page has to load the shared mic and let its frame hear.
import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

const headers = readFileSync('public/_headers', 'utf8');

test('only the voice frame may be framed, and only it and this page get the microphone', () => {
  expect(/Content-Security-Policy: .*frame-src https:\/\/inference\.flisk\.si;/.test(headers)).toBe(true);
  expect(headers).toContain('microphone=(self "https://inference.flisk.si")');
});

test('the shared mic is loaded before the app that wires it', () => {
  const html = readFileSync('index.html', 'utf8');
  expect(html.indexOf('<script src="/voice-mic.js" defer>')).toBeGreaterThan(-1);
  expect(html.indexOf('/voice-mic.js')).toBeLessThan(html.indexOf('/src/main.tsx'));
  expect(readFileSync('public/voice-mic.js', 'utf8')).toContain('window.voiceMic = wire');
});
