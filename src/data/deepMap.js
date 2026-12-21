/**
 * How the deep readings are organised. Each field spans four levels, from general to specific:
 *   1 Overview  -> the whole field
 *   2 Themes    -> the big questions, movements and periods
 *   3 Thinkers  -> one author or leader: what they believed and did
 *   4 Arguments -> one work or argument: exactly what it claims and how it argues
 * A link says "after this, read that", with the reason. Links usually run down a level inside a field; links across
 * fields join related readings. Readings listed here but not yet written are left off the tree until they are.
 */
export const LEVELS = { 1: 'Overview', 2: 'Themes', 3: 'Thinkers', 4: 'Arguments' };

export const TRACKS = [
  { id: 'arabideas', title: 'Arab politics: ideas and movements', blurb: 'Nationalism, Islamism and the left: the ideas that organised Arab politics, and the defeat that tested them.', color: '#4f7cac' },
  { id: 'states', title: 'Arab states: countries, leaders, today', blurb: 'One country at a time: how each state took its shape, who ruled it, and where it stands now.', color: '#3d8f8a' },
  { id: 'palestine', title: 'Palestine: land, exile and literature', blurb: 'The loss of the land, the national movement, and the writers who made exile into literature.', color: '#c2703d' },
  { id: 'tradition', title: 'The Islamic intellectual tradition', blurb: 'Philosophy, theology, Sufism and law: what can be known, what the self is, and how reason meets revelation.', color: '#5a8f5c' },
  { id: 'colonial', title: 'Colonialism and its critics', blurb: 'How colonial rule shaped knowledge and the self, and the thinkers who answered it.', color: '#b08a2e' },
  { id: 'southasia', title: 'South Asia: empire, partition, nations', blurb: 'From the Raj to Partition and after: the nationalists, the Muslim League, and the arguments over 1947.', color: '#c45a7a' },
  { id: 'poetry', title: 'Poetry and literature of the Islamic world', blurb: 'From the desert ode to free verse and the modern novel.', color: '#8a6db8' },
];

// id: [field, kind, short label]. kind: 1 overview, 2 theme, 3 thinker or country, 4 argument (a single work).
export const NODES = {
  // Arab politics: ideas and movements
  'deep-hub-politics': ['arabideas', 1, 'The Arab century'],
  'deep-essay-nationalism': ['arabideas', 2, 'Arab nationalism'],
  'deep-essay-brotherhood': ['arabideas', 2, 'The Muslim Brotherhood'],
  'deep-essay-1967': ['arabideas', 2, 'The 1967 defeat'],
  'deep-arg-aflaq': ['arabideas', 4, 'Aflaq: "Memory of the Arab Prophet"'],
  'deep-arg-milestones': ['arabideas', 4, 'Qutb: Milestones'],
  'deep-arg-azm': ['arabideas', 4, 'al-Azm: Self-Criticism'],

  // Arab states
  'deep-country-egypt': ['states', 2, 'Egypt'],
  'deep-country-syria': ['states', 2, 'Syria'],
  'deep-country-iraq': ['states', 2, 'Iraq'],
  'deep-country-saudi': ['states', 2, 'Saudi Arabia'],
  'deep-country-lebanon': ['states', 2, 'Lebanon'],
  'deep-country-algeria': ['states', 2, 'Algeria'],
  'deep-country-isis': ['states', 3, 'The Islamic State'],
  'deep-essay-2011': ['states', 3, 'Egypt 2011'],
  'deep-arg-rentier': ['states', 4, 'The rentier state'],

  // Palestine
  'deep-hub-exile': ['palestine', 1, 'Palestinian exile'],
  'deep-p135': ['palestine', 2, 'Land and law'],
  'deep-essay-exile': ['palestine', 2, 'Memory and homeland'],
  'deep-essay-plo': ['palestine', 2, 'The PLO and the state'],
  'deep-essay-kanafani': ['palestine', 3, 'Kanafani'],
  'deep-essay-darwish': ['palestine', 3, 'Darwish'],
  'deep-essay-barghouti': ['palestine', 3, 'Barghouti'],
  'deep-essay-khoury': ['palestine', 3, 'Elias Khoury'],
  'deep-arg-mensun': ['palestine', 4, 'Men in the Sun'],
  'deep-arg-resistance': ['palestine', 4, 'Resistance literature'],
  'deep-arg-pessoptimist': ['palestine', 4, 'The Pessoptimist'],
  'deep-arg-memory': ['palestine', 4, 'Memory for Forgetfulness'],

  // The Islamic intellectual tradition
  'deep-hub-self': ['tradition', 1, 'Philosophy in Islam'],
  'deep-hub-islam': ['tradition', 2, 'Law and ijtihad'],
  'deep-essay-sufilove': ['tradition', 2, 'Sufi love'],
  'deep-essay-ghazali': ['tradition', 3, 'al-Ghazali'],
  'deep-essay-reform': ['tradition', 3, 'Muhammad Abduh'],
  'deep-essay-iqbal': ['tradition', 3, 'Iqbal'],
  'deep-p1': ['tradition', 4, 'The closed gate'],
  'deep-p69': ['tradition', 4, 'Iqbal on ijtihad'],
  'deep-arg-tahafut': ['tradition', 4, 'The Incoherence'],
  'deep-arg-faslmaqal': ['tradition', 4, 'The Decisive Treatise'],
  'deep-arg-floatingman': ['tradition', 4, 'The floating man'],

  // Colonialism and its critics
  'deep-hub-colonial': ['colonial', 1, 'Colonial minds'],
  'deep-p41': ['colonial', 2, 'The Orientalism debate'],
  'deep-p159': ['colonial', 2, 'The captive mind'],
  'deep-essay-said': ['colonial', 3, 'Edward Said'],
  'deep-essay-fanon': ['colonial', 3, 'Fanon'],
  'deep-essay-shariati': ['colonial', 3, 'Shariati'],
  'deep-essay-eqbal': ['colonial', 3, 'Eqbal Ahmad'],
  'deep-arg-cesaire': ['colonial', 4, 'Discourse on Colonialism'],
  'deep-arg-memmi': ['colonial', 4, 'Colonizer and Colonized'],
  'deep-arg-onviolence': ['colonial', 4, '"On Violence"'],
  'deep-arg-lazynative': ['colonial', 4, 'The Lazy Native'],
  'deep-arg-maghreb': ['colonial', 4, 'Inventing the Maghreb'],

  // Poetry and literature
  'deep-essay-love': ['tradition', 3, 'Ibn Hazm'],
  'deep-essay-bennabi': ['colonial', 3, 'Bennabi'],
  'deep-sa-partitionlit': ['southasia', 2, 'Partition fiction'],
  'deep-sa-sufism': ['southasia', 2, 'Sufis and the Bengal frontier'],
  'deep-sa-qawwali': ['southasia', 3, 'Qawwali and Khusrau'],
  'deep-sa-ghazal': ['southasia', 2, 'The Urdu ghazal'],
  'deep-sa-tobateksingh': ['southasia', 4, 'Toba Tek Singh'],
  'deep-sa-thirdway': ['southasia', 3, 'Muslims against Partition'],
  'deep-hub-poetry': ['poetry', 1, 'Arabic literature'],
  'deep-p9': ['poetry', 2, 'The ode\'s unity'],
  'deep-essay-andalus': ['poetry', 2, 'Lost al-Andalus'],
  'deep-essay-modernism': ['poetry', 2, 'Free verse'],
  'deep-essay-mahjar': ['poetry', 2, 'The Mahjar'],
  'deep-essay-qabbani': ['poetry', 3, 'Qabbani'],
  'deep-essay-novel': ['poetry', 3, 'Mahfouz'],
  'deep-essay-craft': ['poetry', 4, 'Coleridge'],
  'deep-poem-imrulqays': ['poetry', 3, 'Imru\' al-Qays'],
  'deep-poem-ibnfarid': ['poetry', 3, 'Ibn al-Farid'],
  'deep-poem-khansa': ['poetry', 3, 'al-Khansa\''],
  'deep-poem-mutanabbi': ['poetry', 3, 'al-Mutanabbi'],
};

// [from, to, why]: why you'd read `to` after `from`.
export const LINKS = [
  // Arab politics: ideas and movements
  ['deep-hub-politics', 'deep-essay-nationalism', 'From one nation and many states to the idea of the one nation itself, as its founders imagined it.'],
  ['deep-hub-politics', 'deep-essay-brotherhood', 'The other great movement of the century: political Islam, through the organisation that defined it.'],
  ['deep-hub-politics', 'deep-essay-1967', 'The defeat that broke the regimes built on the idea of one Arab nation.'],
  ['deep-essay-nationalism', 'deep-arg-aflaq', 'The founding text of Ba\'thism, read line by line: Islam, Arabism and the "eternal mission".'],
  ['deep-essay-brotherhood', 'deep-arg-milestones', 'The prison book that split the movement: Qutb\'s argument step by step, and its readers and critics.'],
  ['deep-essay-1967', 'deep-arg-azm', 'The most famous answer to the defeat: al-Azm\'s self-criticism, and how he argued it.'],

  // Arab states
  ['deep-hub-politics', 'deep-country-egypt', 'The largest Arab state, from the Free Officers to Sisi.'],
  ['deep-hub-politics', 'deep-country-syria', 'From the coup-ridden republic to the Assads and the war.'],
  ['deep-hub-politics', 'deep-country-iraq', 'From mandate and monarchy to Saddam, invasion and the sectarian state.'],
  ['deep-hub-politics', 'deep-country-saudi', 'A kingdom built on an alliance of dynasty and doctrine, remade by oil.'],
  ['deep-hub-politics', 'deep-country-lebanon', 'A state built to balance sects, and what happened when the balance broke.'],
  ['deep-hub-politics', 'deep-country-algeria', 'From settler colony and liberation war to the FLN state and its crises.'],
  ['deep-country-egypt', 'deep-essay-2011', 'Egypt\'s uprising and counter-revolution, and why the army ended up at the head of it.'],
  ['deep-country-syria', 'deep-country-isis', 'From the Syrian and Iraqi wars to the rise and fall of the Islamic State.'],
  ['deep-country-iraq', 'deep-country-isis', 'From the post-2003 Iraqi state to the rise and fall of the Islamic State.'],
  ['deep-country-saudi', 'deep-arg-rentier', 'Why oil states need not tax, and so need not represent: the rentier-state argument.'],
  ['deep-essay-1967', 'deep-essay-2011', 'A later generation\'s revolt against the regimes that outlived 1967.'],
  ['deep-essay-brotherhood', 'deep-essay-2011', 'The Brotherhood\'s rise to power and fall in 2011-13 sits at the centre of the Egyptian story.'],

  // Palestine
  ['deep-hub-exile', 'deep-essay-exile', 'From the many forms of Palestinian exile to one argument about them: the homeland as both memory and future.'],
  ['deep-hub-exile', 'deep-p135', 'Before the exile, the land: how Palestinian peasants lost it under Ottoman and British law.'],
  ['deep-hub-exile', 'deep-essay-plo', 'The national movement and its turn from liberation to a state.'],
  ['deep-essay-exile', 'deep-essay-kanafani', 'The homeland essay takes its title from Returning to Haifa; this one goes through Kanafani\'s fiction.'],
  ['deep-essay-exile', 'deep-essay-darwish', 'The homeland argument ends with Darwish; this reading works through his metaphors of exile.'],
  ['deep-essay-exile', 'deep-essay-barghouti', 'Another exile\'s return: what Barghouti\'s 1996 visit to Ramallah changed, and what it could not.'],
  ['deep-essay-exile', 'deep-essay-khoury', 'The Nakba told again a generation later, through many stories instead of one hero.'],
  ['deep-essay-kanafani', 'deep-arg-mensun', 'Kanafani\'s most famous novella, read closely: three men, a water tank, and a question.'],
  ['deep-essay-kanafani', 'deep-arg-resistance', 'Kanafani the critic: the idea of "resistance literature" he named and carried to the Arab world.'],
  ['deep-essay-exile', 'deep-arg-pessoptimist', 'The Palestinian who stayed: Habiby\'s satire of life inside Israel.'],
  ['deep-essay-darwish', 'deep-arg-memory', 'One day in besieged Beirut, 1982: Darwish\'s prose book on memory and forgetting.'],
  ['deep-p135', 'deep-essay-plo', 'From the loss of the land to what the national movement chose to seek.'],

  // The Islamic intellectual tradition
  ['deep-hub-self', 'deep-essay-sufilove', 'From the philosophers\' questions about the self to the Sufis\' answer: love, and how love for God became thinkable.'],
  ['deep-hub-self', 'deep-hub-islam', 'The tradition\'s other pillar: law, and the long argument over independent reasoning.'],
  ['deep-hub-self', 'deep-essay-ghazali', 'The overview\'s al-Ghazali, now in his own account of doubt, breakdown and certainty.'],
  ['deep-hub-self', 'deep-arg-floatingman', 'Ibn Sina\'s thought experiment: a man suspended in the air, aware of nothing but himself.'],
  ['deep-essay-sufilove', 'deep-essay-iqbal', 'Iqbal takes up Sufi love (\'ishq) but refuses the self\'s dissolution in God.'],
  ['deep-essay-ghazali', 'deep-arg-tahafut', 'His attack on the philosophers, argument by argument: the world\'s eternity, God\'s knowledge, the cotton and the fire.'],
  ['deep-arg-tahafut', 'deep-arg-faslmaqal', 'Ibn Rushd\'s reply: why the law itself commands philosophy.'],
  ['deep-hub-islam', 'deep-p1', 'Was the gate of ijtihad ever closed? The scholars\' argument.'],
  ['deep-hub-islam', 'deep-essay-reform', 'Abduh\'s reform: blind imitation refused, whether of the past or of Europe.'],
  ['deep-essay-reform', 'deep-p69', 'A generation after Abduh, Iqbal calls ijtihad Islam\'s "principle of movement".'],
  ['deep-p69', 'deep-essay-iqbal', 'From Iqbal\'s legal reform to the philosophy of the self beneath it.'],
  ['deep-essay-reform', 'deep-essay-brotherhood', 'Al-Banna founded the Brotherhood in 1928 in the line of Abduh and Rida.'],

  // Colonialism and its critics
  ['deep-hub-colonial', 'deep-p41', 'From the right to look back to the most famous argument about who looks at whom: Said\'s Orientalism.'],
  ['deep-hub-colonial', 'deep-p159', 'Who gets to interpret the colonized world\'s own thinkers: Ibn Khaldun and the captive mind.'],
  ['deep-hub-colonial', 'deep-essay-fanon', 'Fanon, at the centre of the overview, read on his own terms.'],
  ['deep-hub-colonial', 'deep-arg-cesaire', 'The founding indictment: Césaire\'s Discourse on Colonialism, step by step.'],
  ['deep-hub-colonial', 'deep-arg-memmi', 'Memmi\'s two portraits: what colonialism does to the colonizer and the colonized.'],
  ['deep-p41', 'deep-essay-said', 'After the Orientalism debate itself, Said\'s thought read as one line from his own exile.'],
  ['deep-p159', 'deep-arg-maghreb', 'How colonial scholarship, Ibn Khaldun in translation among it, invented North Africa as a region.'],
  ['deep-country-algeria', 'deep-arg-maghreb', 'The colonial knowledge that mapped Algeria and its neighbours as "the Maghreb".'],
  ['deep-p159', 'deep-arg-lazynative', 'Alatas\'s own book, read closely: how the "lazy native" was invented and what it served.'],
  ['deep-p41', 'deep-essay-shariati', 'Another answer to Western knowledge of the East: Shariati\'s "return to the self".'],
  ['deep-essay-fanon', 'deep-arg-onviolence', 'The most argued-over chapter Fanon wrote, read step by step.'],
  ['deep-essay-fanon', 'deep-essay-eqbal', 'Ahmad\'s thinking grew out of writing for the Algerian and Vietnamese liberation struggles.'],
  ['deep-essay-said', 'deep-essay-barghouti', 'Said wrote the foreword to I Saw Ramallah.'],
  ['deep-essay-exile', 'deep-essay-said', 'Said\'s writing on exile underpins the homeland argument; here his thought is followed as one line.'],
  ['deep-essay-plo', 'deep-essay-eqbal', 'Ahmad argued the PLO question from inside, urging Arafat in 1983 to recognise Israel.'],

  // Poetry and literature
  ['deep-hub-poetry', 'deep-poem-imrulqays', 'The most famous ode of all, read line by line in Arabic: its words, their roots and what the commentators made of them.'],
  ['deep-p9', 'deep-poem-imrulqays', 'The argument over the ode\'s unity, tested on the poem everyone starts from.'],
  ['deep-poem-imrulqays', 'deep-essay-andalus', 'The Andalusian elegies open at the same ruined campsite; this follows the vocabulary west.'],
  ['deep-hub-poetry', 'deep-poem-ibnfarid', 'The great Sufi wine ode, read line by line in Arabic: is its wine mystical, literal, or both?'],
  ['deep-essay-sufilove', 'deep-poem-ibnfarid', 'The Prince of Lovers\' most famous poem, taken line by line with its wine-and-love vocabulary.'],
  ['deep-poem-imrulqays', 'deep-poem-ibnfarid', 'The ode\'s remembered beloved returns six centuries later as a remembered wine.'],
  ['deep-p159', 'deep-essay-bennabi', 'Like the "captive mind", Bennabi\'s "colonizability" places part of the problem inside the colonized society.'],
  ['deep-essay-sufilove', 'deep-essay-love', 'From love of God to love between people: Ibn Hazm\'s book on human love.'],
  ['deep-essay-love', 'deep-essay-andalus', 'Ibn Hazm wrote as the caliphate of Cordoba fell; this follows how al-Andalus was mourned.'],
  ['deep-hub-poetry', 'deep-poem-khansa', 'The greatest elegist of early Arabic, read line by line: a sister\'s grief and the demand for vengeance.'],
  ['deep-poem-imrulqays', 'deep-poem-khansa', 'From the ode\'s remembered campsite to the elegy\'s remembered brother: the other great early form, in Arabic.'],
  ['deep-hub-poetry', 'deep-poem-mutanabbi', 'The proudest poet in Arabic, read line by line: his reproach to Sayf al-Dawla and the "pearls and bricks" quarrel.'],
  ['deep-poem-imrulqays', 'deep-poem-mutanabbi', 'Three centuries on, the desert ode becomes a court poem of praise and reproach.'],
  ['deep-essay-nationalism', 'deep-sa-thirdway', 'A second argument over whether a nation can hold religion without being defined by it: Azad, Abdullah and Ghaffar Khan against Partition.'],
  ['deep-essay-iqbal', 'deep-sa-thirdway', 'Iqbal\'s heirs split over Pakistan; these three Muslims argued for one India.'],
  ['deep-sa-partitionlit', 'deep-sa-thirdway', 'The stories recorded the split these men argued against.'],
  ['deep-essay-exile', 'deep-sa-partitionlit', '1947-48 under one empire: the Nakba and Partition, and the literatures each left behind.'],
  ['deep-essay-eqbal', 'deep-sa-partitionlit', 'Eqbal Ahmad walked out of Bihar in 1947 and borrowed Manto\'s "no man\'s land" for partition.'],
  ['deep-arg-memory', 'deep-sa-partitionlit', 'Stammer and scream: Darwish\'s besieged prose and the "mute speech" of the Partition story.'],
  ['deep-essay-sufilove', 'deep-sa-sufism', 'Sufi love as a doctrine; here Sufism as an institution that changed a whole region.'],
  ['deep-p41', 'deep-sa-sufism', 'Colonial stereotypes of Islam "spread by the sword", tested against the census: a case study for the Orientalism debate.'],
  ['deep-sa-sufism', 'deep-sa-qawwali', 'From the shrine as an institution to what happens inside it: the sung assembly at Nizamuddin.'],
  ['deep-poem-ibnfarid', 'deep-sa-qawwali', 'The wine, the tavern and the cupbearer of Sufi poetry, sung in a Delhi shrine.'],
  ['deep-hub-poetry', 'deep-sa-ghazal', 'The Arabic love lyric, carried through Persian into Urdu: the ghazal and the critics who turned on it.'],
  ['deep-sa-ghazal', 'deep-essay-iqbal', 'Iqbal remade the ghazal\'s nightingale as a falcon; this follows the philosophy behind it.'],
  ['deep-p41', 'deep-sa-ghazal', 'Colonial knowledge at work: Macaulay\'s Minute and the reformers who taught Urdu poets to distrust their own tradition.'],
  ['deep-sa-partitionlit', 'deep-sa-tobateksingh', 'The most famous Partition story, read sentence by sentence in Urdu and in three Englishes.'],
  ['deep-arg-mensun', 'deep-sa-tobateksingh', 'Another death at a border: Kanafani\'s silent tank and the scream on Manto\'s nameless strip of land.'],
  ['deep-hub-poetry', 'deep-p9', 'The ode\'s necklace of loose pearls, taken up as a live scholarly argument about whether it is one poem.'],
  ['deep-hub-poetry', 'deep-essay-andalus', 'How al-Andalus was mourned in the language of the Arabian ode.'],
  ['deep-hub-poetry', 'deep-essay-modernism', 'After 1947, free verse broke the classical form; this follows the revolution through Adonis.'],
  ['deep-hub-poetry', 'deep-essay-mahjar', 'The emigrants to the Americas and what they made of Arabic writing and the homeland.'],
  ['deep-essay-modernism', 'deep-essay-qabbani', 'A contemporary of the modernists, read through the politics his love poetry carried.'],
  ['deep-hub-poetry', 'deep-essay-novel', 'The modern novel at its height: Mahfouz\'s brothers, sisters and the nation.'],
  ['deep-p9', 'deep-essay-craft', 'Another argument over what makes a poem hold together, this time Coleridge\'s.'],
  ['deep-essay-darwish', 'deep-essay-modernism', 'Darwish wrote inside the free-verse revolution this reading traces through Adonis.'],
  ['deep-essay-1967', 'deep-essay-qabbani', 'Qabbani\'s turn from love poetry to politics came with the 1967 defeat.'],
  ['deep-essay-1967', 'deep-essay-novel', 'Mahfouz\'s sibling rivalry reads the nation turning on itself after 1967.'],
];
