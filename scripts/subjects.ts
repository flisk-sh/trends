// What joins the sites (docs/adr/0003): a subject, and which label of which site is about it. The labels themselves belong to the
// sites: games public/kinds.json, videos src/subjects.js, ranker src/kinds.js.
export const SUBJECTS: Record<string, string> = {
  space: 'Space', city: 'Cities', history: 'History', sea: 'The sea', animals: 'Animals', food: 'Food', computers: 'Computers', nature: 'Nature', machines: 'Machines', music: 'Music', money: 'Money',
  weather: 'Weather', buildings: 'Buildings', cars: 'Cars', magic: 'Magic', monsters: 'Monsters', mountains: 'Mountains', sky: 'Sky', winter: 'Winter', '3d': '3D', data: 'Data and maps',
};

/** The topics of Search and Library, and the kinds of place of Maps: the ids that Analytics takes (its src/topics.js), with our words for them
 *  (docs/adr/0007). A topic with the name of a subject stands next to it. */
export const ASKED: Record<string, string> = {
  ai: 'AI', animals: 'Animals', art: 'Art', books: 'Books', buildings: 'Buildings', cars: 'Cars', city: 'Cities', computers: 'Computers', films: 'Films', food: 'Food', games: 'Games', history: 'History', machines: 'Machines',
  maths: 'Maths', music: 'Music', nature: 'Nature', plants: 'Plants', science: 'Science', sea: 'The sea', space: 'Space', sport: 'Sport', travel: 'Travel', weather: 'Weather',
};
export const PLACES: Record<string, string> = {
  airport: 'Airports', beach: 'Beaches', cafe: 'Cafes', camping: 'Camping', charging: 'Charging', cinema: 'Cinemas', climbing: 'Climbing', garden: 'Gardens', hotel: 'Hotels', library: 'Libraries', market: 'Markets', mountain: 'Mountains', museum: 'Museums', park: 'Parks',
  parking: 'Parking', playground: 'Playgrounds', pool: 'Swimming', restaurant: 'Restaurants', shop: 'Shops', sight: 'Sights', sports: 'Sports', station: 'Stations', supermarket: 'Supermarkets', themepark: 'Theme parks', theatre: 'Theatres', town: 'Towns', water: 'Lakes and rivers', zoo: 'Zoos',
};
/** Which subject a kind of place is about. */
export const PLACE: Record<string, string> = { beach: 'sea', cafe: 'food', restaurant: 'food', supermarket: 'food', mountain: 'mountains', park: 'nature', garden: 'nature', water: 'nature', sight: 'buildings', town: 'city', zoo: 'animals', charging: 'cars', parking: 'cars', museum: 'history' };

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
