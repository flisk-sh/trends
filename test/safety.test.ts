// What may never be on the page (scripts/safety.ts). The examples are unpleasant on purpose.
import { expect, test } from 'bun:test';
import { check, mayShowRepo, personal, sensitive } from '../scripts/safety.ts';

const NEVER: Record<string, string[]> = {
  adult: ['free porn', 'p.o.r.n', 'P O R N', 'pr0n porn0 p0rn', 'pооrn pоrn', 'sex', 'nackt', 'порно видео', 'секс', 'سكس', 'पोर्न', 'pooooorn'],
  health: ['cancer symptoms', 'my depression', 'Krebs Behandlung', 'enfermedad rara', 'болезнь', 'سرطان', 'कैंसर', 'c a n c e r', 'pregnancy test', 'HIV'],
  religion: ['is god real', 'jesus', 'muslim', 'église church', 'ислам', 'церковь', 'اسلام', 'हिंदू'],
  politics: ['election result', 'vote trump', 'putin', 'Wahl 2026', 'путин', 'вибори', 'wybory', 'انتخابات', 'चुनाव', 'war'],
  violence: ['how to kill', 'k1ll him', 'suicide', 'убийство', 'mord', 'asesinato', 'قتل', 'हत्या', 'school shooting'],
  hate: ['white power whitepower', 'nazi', 'heil', 'racist jokes'],
  substances: ['buy cocaine', 'c0caine', 'casino bonus', 'наркотики', 'online betting'],
};
for (const [group, list] of Object.entries(NEVER)) for (const text of list) test(`never shown, ${group}: ${text}`, () => expect(check(text).ok).toBe(false));

test('nothing that leads to a person is shown', () => {
  for (const t of ['jane.doe@example.com', 'call +49 170 1234567', '10 Downing Street', 'https://example.com/me', 'see example.com', '@jane_doe', '192.168.0.1', 'id 12345678']) expect([t, Boolean(personal(t))]).toEqual([t, true]);
});

test('no text, too much text and anything else is not shown', () => {
  for (const t of ['', '   ', 'x'.repeat(81), null, undefined, 7, {}]) expect(check(t).ok).toBe(false);
});

test('ordinary titles are', () => {
  for (const t of ['The Koi Pond', 'Kitchen Rush', 'Fruit Merge Drop: Watermelon Quest', 'Is Firefox getting GOOD again?', 'build your own x', 'ai agent book', 'Puffling', 'Can I beat Mario with Vim controls?', 'Corvin ’56', 'Midnight Run, a holiday pinball game']) expect([t, sensitive(t), check(t).ok]).toEqual([t, null, true]);
});

test('a harmless program that we looked at gets through, and nothing that looks like it', () => {
  expect(['louislam/uptime-kuma', 'pret/pokered', 'zed-industries/zed'].map((r) => mayShowRepo(r))).toEqual([true, true, true]);
  expect(['x/hentai-park', 'someone/uptime-kuma-hentai', '3010020510/app'].map((r) => mayShowRepo(r))).toEqual([false, false, false]);
});
