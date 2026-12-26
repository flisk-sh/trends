// What joins the sites (docs/adr/0003): a subject, and which label of which site is about it. The labels themselves belong to the
// sites: games public/kinds.json, videos src/subjects.js, ranker src/kinds.js.
export const SUBJECTS: Record<string, string> = {
  space: 'Space', city: 'Cities', history: 'History', sea: 'The sea', animals: 'Animals', food: 'Food', computers: 'Computers', nature: 'Nature', machines: 'Machines', music: 'Music', money: 'Money',
  weather: 'Weather', buildings: 'Buildings', cars: 'Cars', magic: 'Magic', monsters: 'Monsters', mountains: 'Mountains', sky: 'Sky', winter: 'Winter', '3d': '3D', data: 'Data and maps',
};

/** A film subject of flisk-sh/videos. The narrow one wins over the wide one. */
export const FILM: Record<string, string> = {
  space: 'space', cities: 'city', history: 'history', computers: 'computers', music: 'music', 'computers/blender': '3d', 'nature/sea': 'sea', 'nature/animals': 'animals', 'nature/wild': 'nature', 'life/food': 'food', 'making/inventions': 'machines',
};

/** A kind of product of flisk-sh/ranker. */
export const TOOL: Record<string, string> = {
  'play/three': '3d', 'apps/money': 'money', 'apps/media': 'music', 'learning/data': 'data', 'code/servers': 'computers', 'code/terminal': 'computers', 'apps/things': 'machines',
};

/** Films with one of these words, in the words we wrote for them or in the title, are not on the map and in no number. */
export const HOLD_BACK = /(?<!\p{L})(health|politics|religion|justice|war|horror|iran|sex|suicide|murder)(?!\p{L})/iu;
