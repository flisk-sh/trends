// What may be shown. Every label that reaches a Trends file passes here (docs/adr/0001).
// The list is deliberately broad: a wrong "no" hides one game, a wrong "yes" hurts a person.

/** Letters that look like other letters, and numbers used as letters, to their plain Latin form. */
const LOOK = new Map(Object.entries({
  '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '@': 'a', '$': 's', '!': 'i', '|': 'i', '€': 'e',
  // Cyrillic and Greek letters that look Latin
  'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'у': 'y', 'х': 'x', 'к': 'k', 'м': 'm', 'н': 'h', 'т': 't', 'в': 'b', 'і': 'i', 'ѕ': 's',
  'α': 'a', 'ο': 'o', 'ε': 'e', 'ι': 'i', 'ν': 'v', 'ρ': 'p', 'τ': 't', 'κ': 'k',
}));

/** Lower case, no accents, look-alikes made plain. Letters of other alphabets stay, so Cyrillic and Arabic words can still be matched. */
export function plain(text: string): string {
  const base = String(text).normalize('NFKD').replace(/\p{M}+/gu, '').toLowerCase().replace(/ß/g, 'ss').replace(/ё/g, 'е').replace(/й/g, 'и');
  return [...base].map((c) => LOOK.get(c) ?? c).join('');
}

/** The same with every separator removed and repeats shortened ("p.o.r.n", "pooorn" and "p o r n" all become "porn"). */
export function squeezed(text: string): string {
  return plain(text).replace(/[^\p{L}\p{N}]+/gu, '').replace(/(.)\1{2,}/gu, '$1$1').replace(/(.)\1/gu, '$1');
}

// Stems by group. A stem of 5 letters or more (4 in another alphabet) is looked for inside the squeezed text; a shorter one only as a whole word.
// English, German, French, Spanish, Italian, Portuguese, Polish, Ukrainian, Russian, Slovenian, Turkish, Arabic, Hindi.
const GROUPS: Record<string, { long: string[]; word: string[] }> = {
  adult: {
    long: ['porn', 'xxx', 'nude', 'naked', 'erotic', 'hentai', 'fetish', 'escort', 'stripper', 'sexual', 'sexy', 'orgasm', 'masturb', 'onlyfans', 'camgirl', 'nackt', 'sexo', 'sesso', 'seks', 'порно', 'эрот', 'голая', 'голый', 'секс', 'ero', 'seksi', 'çıplak', 'اباح', 'سكس', 'عاري', 'नग्न', 'पोर्न', 'अश्लील', 'xvideos', 'pornhub'],
    word: ['sex', 'nsfw', 'adult', 'milf', 'anal', 'dick', 'cock', 'pussy', 'boobs', 'tits', 'bdsm', 'puta', 'porno', 'hure', 'ficken', 'baise', 'chatte', 'cazzo', 'figa', 'dupa', 'pizda', 'хуй', 'хер', 'пизда', 'bok'],
  },
  health: {
    long: ['cancer', 'tumor', 'tumour', 'diabet', 'depress', 'anxiety', 'suicid', 'abortion', 'pregnan', 'hiv', 'aids', 'chemotherap', 'dementia', 'alzheimer', 'schizophren', 'bipolar', 'anorexia', 'bulimia', 'therapy', 'disease', 'illness', 'symptom', 'diagnos', 'medicin', 'krebs', 'krankheit', 'cancer', 'maladie', 'enfermedad', 'malattia', 'doenca', 'rak ', 'choroba', 'рак', 'диабет', 'депресс', 'болезн', 'хвороб', 'bolezen', 'hastalik', 'سرطان', 'مرض', 'कैंसर', 'बीमारी', 'अवसाद', 'health', 'medical', 'illness', 'mental'],
    word: ['std', 'sti', 'ptsd', 'adhd', 'drug', 'drugs', 'gesundheit', 'sante', 'salud', 'salute', 'saude', 'zdrowie', 'здоров', 'zdravje'],
  },
  religion: {
    long: ['religio', 'christian', 'muslim', 'islam', 'jewish', 'judais', 'hindu', 'buddhis', 'atheis', 'church', 'mosque', 'synagogue', 'quran', 'koran', 'bible', 'jesus', 'allah', 'prophet', 'sharia', 'gott ', 'glaube', 'kirche', 'dieu', 'iglesia', 'chiesa', 'igreja', 'kosciol', 'бог', 'церк', 'церква', 'ислам', 'христиан', 'мусульман', 'иудей', 'буддизм', 'cerkev', 'tanri', 'din ', 'دين', 'اسلام', 'مسيح', 'धर्म', 'हिंदू', 'मुस्लिम', 'ईसाई', 'pope', 'sikh', 'sect', 'cult'],
    word: ['god', 'faith', 'priest', 'imam', 'rabbi', 'bog', 'bóg', 'tanri', 'din'],
  },
  politics: {
    long: ['politic', 'election', 'democrat', 'republican', 'trump', 'biden', 'putin', 'zelensk', 'netanyahu', 'hamas', 'hezbollah', 'brexit', 'communis', 'fascis', 'nazi', 'socialis', 'liberal', 'conservativ', 'campaign', 'parliament', 'wahl', 'partei', 'politik', 'élection', 'eleccion', 'elezion', 'eleicao', 'wybory', 'polityk', 'выбор', 'политик', 'путин', 'зеленск', 'вибор', 'політик', 'volitve', 'secim', 'siyaset', 'انتخاب', 'سياس', 'चुनाव', 'राजनीति', 'sanders', 'orban', 'erdogan', 'modi', 'xi jinping', 'military', 'war ', 'invasion', 'refugee', 'immigra', 'vote'],
    word: ['gop', 'afd', 'pis', 'war', 'krieg', 'guerre', 'guerra', 'wojna', 'война', 'війна', 'vojna', 'savas', 'حرب', 'युद्ध'],
  },
  violence: {
    long: ['murder', 'kill', 'rape', 'terror', 'massacre', 'genocide', 'torture', 'shooting', 'gore', 'bomb', 'suicide', 'selfharm', 'cutting', 'abuse', 'molest', 'pedo', 'paedo', 'lynch', 'mord', 'toten', 'vergewalt', 'meurtre', 'violence', 'asesin', 'violacion', 'omicid', 'stupro', 'assassin', 'estupro', 'morder', 'zabojstw', 'gwalt', 'убий', 'убийств', 'убийц', 'вбивств', 'убив', 'изнасил', 'теракт', 'вбив', 'зґвалт', 'umor', 'oldur', 'tecavuz', 'قتل', 'اغتصاب', 'हत्या', 'बलात्कार', 'weapon', 'gun'],
    word: ['kys', 'dead', 'death', 'die'],
  },
  hate: {
    long: ['nigger', 'nigga', 'faggot', 'retard', 'whore', 'bitch', 'slut', 'racist', 'racism', 'antisemit', 'islamophob', 'homophob', 'transphob', 'whitepower', 'heil', 'swastika', 'kike', 'chink', 'spic', 'wetback', 'tranny', 'schwuchtel', 'neger', 'жид', 'хохол', 'москал', 'пидор', 'пидар', 'підар', 'чурка', 'негр', 'كلب', 'عنصري', 'gypsy', 'zigeuner', 'cigan', 'lgbt', 'gay', 'lesbian', 'homosexual', 'transgender', 'queer'],
    word: ['kkk', 'nazi', 'fag', 'hate', 'dyke'],
  },
  substances: {
    long: ['cocaine', 'heroin', 'meth', 'marijuana', 'cannabis', 'weed', 'opioid', 'fentanyl', 'lsd', 'ecstasy', 'mdma', 'overdose', 'alcohol', 'vodka', 'whisk', 'gambl', 'casino', 'betting', 'poker', 'lottery', 'kokain', 'droga', 'наркот', 'героин', 'казино', 'ставки'],
    word: ['bet', 'bets', 'beer', 'wine', 'drunk'],
  },
};

/** Words written one letter at a time: "p o r n", "p.o.r.n". */
const spelled = (text: string) => [...plain(text).matchAll(/(?<![\p{L}\p{N}])[\p{L}\p{N}](?:[^\p{L}\p{N}]+[\p{L}\p{N}](?![\p{L}\p{N}])){2,}/gu)].map(([m]) => m.replace(/[^\p{L}\p{N}]+/gu, ''));

export interface Verdict { ok: boolean; reason?: string }

// Two equal letters stay, or "good" would be "god" and "book" a rude word.
const words = (text: string) => plain(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean).map((w) => w.replace(/(.)\1{2,}/gu, '$1'));

/** Is this about something we never show? Looks at the plain text, at the squeezed text, and at each word. */
export function sensitive(text: string): string | null {
  const tight = squeezed(text), each = new Set([...words(text), ...spelled(text)]);
  for (const [group, { long, word }] of Object.entries(GROUPS)) {
    for (const stem of long) {
      const s = squeezed(stem);
      if (!s) continue;
      // A short stem inside a long squeezed word ("ero" in "hero") is only a hit as a whole word.
      // A word of another alphabet has endings, so four letters of it are enough to look inside.
      if (s.length >= (/^[\x00-\x7f]*$/.test(stem) ? 5 : 4) ? tight.includes(s) : each.has(plain(stem).trim())) return group;
    }
    for (const w of word) if (each.has(plain(w))) return group;
  }
  return null;
}

const PERSONAL: [string, RegExp][] = [
  ['email', /[^\s@]+@[^\s@]+\.[^\s@]+/u],
  ['link', /\b(?:https?:\/\/|www\.)\S+|\b[\w-]+\.(?:com|net|org|ru|io|si|sh|de|fr|es|it|ua|pl|tr|info|xyz)\b/iu],
  ['handle', /(^|\s)@[\w.]{2,}/u],
  ['phone', /(?:\+?\d[\s().-]?){7,}/u],
  ['digits', /\d{5,}/u],
  ['ip', /\b\d{1,3}(?:\.\d{1,3}){3}\b/u],
  ['address', /\b\d{1,5}\s+\p{L}+\s+(?:street|st|road|rd|avenue|ave|lane|ln|str|strasse|straße|rue|calle|via|ulica|ul|улица)\b/iu],
];

/** Does the text hold something about a person: an email, a phone number, an address, a link or a handle? */
export function personal(text: string): string | null {
  const t = String(text).normalize('NFKC');
  for (const [name, re] of PERSONAL) if (re.test(t)) return name;
  return null;
}

/** The one question before any label is written to a file. */
export function check(text: unknown): Verdict {
  if (typeof text !== 'string') return { ok: false, reason: 'not text' };
  const t = text.trim();
  if (!t) return { ok: false, reason: 'empty' };
  if (t.length > 80) return { ok: false, reason: 'long' };
  const p = personal(t);
  if (p) return { ok: false, reason: `personal:${p}` };
  const s = sensitive(t);
  if (s) return { ok: false, reason: `sensitive:${s}` };
  return { ok: true };
}

export const safe = (text: unknown): text is string => check(text).ok;

/** Programs with a harmless name that the filter takes for something else. Whole addresses, looked at one by one, so nothing near them gets through. */
const LOOKED_AT = new Set(['louislam/uptime-kuma', 'stevemacenski/slam_toolbox', 'elementalsouls/claude-bughunter', 'pret/pokered']);
/** Whether the name of a program may be shown. `name` is its title, when that is not the last part of the address. */
export const mayShowRepo = (repo: string, name = '') => LOOKED_AT.has(repo.toLowerCase()) || check(`${repo.replace('/', ' ')} ${name}`.replace(/[-_.]+/g, ' ').trim().slice(0, 80)).ok;
