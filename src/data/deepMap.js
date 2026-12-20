/**
 * How the deep readings connect. Each reading belongs to one track; a link says "after this, read that" with a
 * one-line reason. A reading with no incoming link inside the map is a starting point. Depth (how far into the
 * map a reading sits) is computed from the links, so the more you read the further in you go.
 */
export const TRACKS = [
  { id: 'exile', title: 'Exile and homeland', blurb: 'Palestinian and Levantine writers on the lost homeland, from one broad study to single writers.', color: '#c2703d' },
  { id: 'politics', title: 'The Arab century', blurb: 'Land, nation, defeat, the Palestinian movement and the uprisings, in the order they happened.', color: '#4f7cac' },
  { id: 'islam', title: 'Islamic thought and reform', blurb: 'Reasoning from the sources, and the reformers who reopened it under colonial pressure.', color: '#5a8f5c' },
  { id: 'self', title: 'Philosophy, love and the self', blurb: 'What can be known for certain, what love is, and what a self is, from the philosophers and Sufis to Iqbal.', color: '#a0577a' },
  { id: 'poetry', title: 'Poetry and the novel', blurb: 'The classical ode and what grew from it and against it, to the modern novel.', color: '#8a6db8' },
  { id: 'colonial', title: 'Colonialism and the mind', blurb: 'How colonial rule shaped knowledge and the self, and the thinkers who answered it.', color: '#b08a2e' },
];

export const NODES = {
  'deep-hub-exile': 'exile',
  'deep-hub-politics': 'politics',
  'deep-hub-islam': 'islam',
  'deep-hub-self': 'self',
  'deep-hub-poetry': 'poetry',
  'deep-hub-colonial': 'colonial',
  'deep-essay-exile': 'exile',
  'deep-essay-kanafani': 'exile',
  'deep-essay-darwish': 'exile',
  'deep-essay-barghouti': 'exile',
  'deep-essay-khoury': 'exile',
  'deep-essay-mahjar': 'exile',

  'deep-p135': 'politics',
  'deep-essay-nationalism': 'politics',
  'deep-essay-1967': 'politics',
  'deep-essay-plo': 'politics',
  'deep-essay-brotherhood': 'politics',
  'deep-essay-2011': 'politics',

  'deep-p1': 'islam',
  'deep-essay-reform': 'islam',
  'deep-p69': 'islam',
  'deep-essay-iqbal': 'self',

  'deep-essay-sufilove': 'self',
  'deep-essay-love': 'self',
  'deep-essay-ghazali': 'self',

  'deep-p9': 'poetry',
  'deep-essay-andalus': 'poetry',
  'deep-essay-craft': 'poetry',
  'deep-essay-modernism': 'poetry',
  'deep-essay-qabbani': 'poetry',
  'deep-essay-novel': 'poetry',

  'deep-p41': 'colonial',
  'deep-essay-said': 'colonial',
  'deep-essay-fanon': 'colonial',
  'deep-p159': 'colonial',
  'deep-essay-bennabi': 'colonial',
  'deep-essay-shariati': 'colonial',
  'deep-essay-eqbal': 'colonial',
};

// [from, to, why]: why you'd read `to` after `from`.
export const LINKS = [
  // Overviews into each track
  ['deep-hub-exile', 'deep-essay-exile', 'From the many forms of Palestinian exile to one argument about them: the homeland as both memory and future.'],
  ['deep-hub-politics', 'deep-essay-nationalism', 'From one nation and many states to the idea of the one nation itself, as its founders imagined it.'],
  ['deep-hub-politics', 'deep-p135', 'Before the nation-states: how Palestinian peasants lost their land under Ottoman and British law.'],
  ['deep-hub-islam', 'deep-p1', 'The overview says the door of ijtihad was never locked; here is the scholars\' argument over whether it ever closed.'],
  ['deep-hub-self', 'deep-essay-sufilove', 'From the philosophers\' questions about the self to the Sufis\' answer: love, and how love for God became thinkable.'],
  ['deep-hub-self', 'deep-essay-ghazali', 'The overview\'s al-Ghazali, now in his own account of doubt, breakdown and certainty.'],
  ['deep-hub-poetry', 'deep-p9', 'The ode\'s necklace of loose pearls, taken up as a live scholarly argument about whether it is one poem.'],
  ['deep-hub-colonial', 'deep-p41', 'From the right to look back to the most famous argument about who looks at whom: Said\'s Orientalism.'],
  ['deep-hub-colonial', 'deep-essay-fanon', 'Fanon, at the centre of the overview, read on his own terms.'],

  // Exile and homeland
  ['deep-essay-exile', 'deep-essay-kanafani', 'The homeland essay takes its title from Returning to Haifa; this one goes through Kanafani\'s fiction from Men in the Sun on.'],
  ['deep-essay-exile', 'deep-essay-darwish', 'The homeland argument ends with Darwish; this reading works through his metaphors of exile one by one.'],
  ['deep-essay-exile', 'deep-essay-barghouti', 'Another exile\'s return: what Barghouti\'s 1996 visit to Ramallah changed, and what it could not.'],
  ['deep-essay-exile', 'deep-essay-mahjar', 'An earlier exile from Bilad al-Sham: the emigrants to America, and what they made of the homeland.'],
  ['deep-essay-exile', 'deep-essay-said', 'Said\'s writing on exile underpins the homeland argument; here his thought is followed as one line.'],
  ['deep-essay-kanafani', 'deep-essay-khoury', 'The Nakba told again a generation later, through many stories instead of one hero.'],
  ['deep-essay-darwish', 'deep-essay-modernism', 'Darwish wrote inside the free-verse revolution this reading traces through Adonis.'],

  // The Arab century
  ['deep-p135', 'deep-essay-plo', 'From how Palestinians lost the land under Ottoman and Mandate law to what their national movement chose to seek.'],
  ['deep-essay-nationalism', 'deep-essay-1967', 'The idea of the one Arab nation, then the defeat that broke the regimes built on it.'],
  ['deep-essay-1967', 'deep-essay-plo', 'After 1967 the Palestinian resistance rose as the regimes fell; this follows the PLO\'s road to a state.'],
  ['deep-essay-1967', 'deep-essay-2011', 'A later generation\'s revolt against the regimes that outlived 1967.'],
  ['deep-essay-brotherhood', 'deep-essay-2011', 'The Brotherhood\'s rise to power and fall in 2011-13 sits at the centre of the Egyptian story.'],
  ['deep-essay-plo', 'deep-essay-eqbal', 'Ahmad argued the PLO question from inside, urging Arafat in 1983 to recognise Israel.'],
  ['deep-essay-1967', 'deep-essay-qabbani', 'Qabbani\'s turn from love poetry to politics came with the 1967 defeat.'],
  ['deep-essay-1967', 'deep-essay-novel', 'Mahfouz\'s sibling rivalry reads the nation turning on itself under tyranny and after 1967.'],

  // Islamic thought and reform
  ['deep-p1', 'deep-essay-reform', 'Abduh\'s reform turns on the same pair, blind imitation (taqlid) and independent reasoning (ijtihad).'],
  ['deep-essay-reform', 'deep-p69', 'A generation after Abduh, Iqbal calls ijtihad Islam\'s "principle of movement".'],
  ['deep-p69', 'deep-essay-iqbal', 'From Iqbal\'s legal reform to the philosophy of the self beneath it.'],
  ['deep-essay-reform', 'deep-essay-brotherhood', 'Al-Banna founded the Brotherhood in 1928 in the line of Abduh and Rida; this follows the organisation he built.'],
  ['deep-essay-reform', 'deep-essay-bennabi', 'Bennabi asks why reform had not stopped the decline, and answers with "colonizability".'],

  // Philosophy, love and the self
  ['deep-essay-sufilove', 'deep-essay-love', 'From love of God to love between people: Ibn Hazm\'s book on human love, written in exile.'],
  ['deep-essay-sufilove', 'deep-essay-ghazali', 'Al-Ghazali appears in the Sufi story; here is his own account of doubt and the turn to Sufism.'],
  ['deep-essay-sufilove', 'deep-essay-iqbal', 'Iqbal takes up Sufi love (\'ishq) but refuses the self\'s dissolution in God.'],
  ['deep-essay-love', 'deep-essay-andalus', 'Ibn Hazm wrote as the caliphate of Cordoba fell; this reading follows how al-Andalus was mourned.'],

  // Poetry and the novel
  ['deep-p9', 'deep-essay-andalus', 'The elegies for the cities of al-Andalus mourn in the language of the ode\'s opening, the nasib.'],
  ['deep-p9', 'deep-essay-craft', 'Another argument over what makes a poem hold together, this time Coleridge\'s.'],
  ['deep-p9', 'deep-essay-modernism', 'After 1947 free verse broke the classical form; this follows the revolution through Adonis.'],
  ['deep-essay-modernism', 'deep-essay-qabbani', 'A contemporary of the modernists, read through the politics his love poetry carried.'],

  // Colonialism and the mind
  ['deep-p41', 'deep-essay-said', 'After the Orientalism debate itself, Said\'s thought read as one line from his own exile.'],
  ['deep-p41', 'deep-essay-fanon', 'Another account of how colonial rule shapes the colonized\'s sense of self.'],
  ['deep-p41', 'deep-p159', 'Who gets to interpret Ibn Khaldun: the Orientalism question applied to social science.'],
  ['deep-p159', 'deep-essay-bennabi', 'Like Alatas\'s "captive mind", Bennabi\'s "colonizability" places part of the problem inside the colonized society.'],
  ['deep-essay-fanon', 'deep-essay-shariati', 'Shariati read Fanon and wrote to him; this asks what his "return to the self" meant.'],
  ['deep-essay-fanon', 'deep-essay-eqbal', 'Ahmad\'s thinking grew out of writing for the Algerian and Vietnamese liberation struggles; his essays turn them into a theory of legitimacy.'],
  ['deep-essay-bennabi', 'deep-essay-shariati', 'Both ask what a colonized Muslim society must return to, and both refuse a simple return to the past.'],
  ['deep-essay-said', 'deep-essay-barghouti', 'Said wrote the foreword to I Saw Ramallah.'],
  ['deep-essay-said', 'deep-essay-eqbal', 'Another exiled intellectual on Palestine, arguing from inside the movement\'s own debates about power and legitimacy.'],
];
