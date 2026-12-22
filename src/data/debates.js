/**
 * The great arguments the deep readings stage. Each debate is a question, the sides as the readings present them
 * (with the people the readings name for each side), and the readings where it is argued. Every side and name is
 * taken from the readings themselves; the app takes no side. Readings not yet loaded are left out automatically.
 */
export const DEBATES = [
  {
    id: 'reason-good-evil',
    question: 'Can reason know good and evil before revelation?',
    framing: 'The theologians\' deepest quarrel, and the one still alive: is an act good by a standard reason can see, or good because God commands it?',
    sides: [
      { label: 'Reason knows the good', voices: 'The Mu\'tazila (the judge \'Abd al-Jabbar), whose ethics the Shi\'a kept alive' },
      { label: 'Good is what God commands', voices: 'al-Ash\'ari and the school carried on by al-Baqillani and al-Juwayni' },
    ],
    readings: ['deep-tr-kalam', 'deep-th-ashari', 'deep-th-juwayni'],
  },
  {
    id: 'ghazali-philosophy',
    question: 'Did al-Ghazali end philosophy in Islam?',
    framing: 'The Incoherence of the Philosophers, Ibn Rushd\'s reply, and the modern story of a rational West and a mystical East.',
    sides: [
      { label: 'A turning point against reason', voices: 'al-Jabiri\'s "Oriental" turn; the decline narratives' },
      { label: 'Philosophy went on, in new dress', voices: 'Ibn Rushd\'s Decisive Treatise; the later kalam and philosophical traditions' },
    ],
    readings: ['deep-arg-tahafut', 'deep-essay-ghazali', 'deep-arg-faslmaqal', 'deep-th-jabiri', 'deep-hub-self'],
  },
  {
    id: 'gate-ijtihad',
    question: 'Did the gate of ijtihad close?',
    framing: 'Whether independent legal reasoning stopped around the tenth century, and what that claim did for modern reformers.',
    sides: [
      { label: 'It closed, and must reopen', voices: 'Schacht\'s closure thesis; the reformers from al-Afghani and Abduh to Iqbal' },
      { label: 'It never closed', voices: 'Hallaq\'s 1984 argument and the historians who followed' },
    ],
    readings: ['deep-p1', 'deep-hub-islam', 'deep-p69', 'deep-essay-reform'],
  },
  {
    id: 'shafii-architect',
    question: 'Was al-Shafi\'i the "master architect" of Islamic law?',
    framing: 'How legal knowledge was founded: one man\'s Risala, or a slow collective work.',
    sides: [
      { label: 'The architect', voices: 'Schacht\'s verdict of "mastery"; El Shamsy on the turn from local tradition to hadith' },
      { label: 'Too far ahead of his time to be heeded', voices: 'Hallaq (1993), as Shukri, Najah Nadi Ahmad and Melchert report him' },
    ],
    readings: ['deep-arg-risala', 'deep-tr-usul', 'deep-p1'],
  },
  {
    id: 'ibnarabi-unity',
    question: 'Is Ibn Arabi\'s "unity of being" pantheism?',
    framing: 'One existence and many manifestations: monism, mysticism, or unbelief.',
    sides: [
      { label: 'Pantheism', voices: 'Ibn Taymiyya: "the Creator is the creation"' },
      { label: 'Panentheism or acosmism', voices: 'Alsamaani, who calls the pantheist reading the worst supported' },
      { label: 'A theory of self-manifestation', voices: 'Izutsu (tajalli); Chittick: the term is not his, but "the idea permeates his works"' },
    ],
    readings: ['deep-th-ibnarabi', 'deep-arg-fusus', 'deep-th-ibntaymiyya'],
  },
  {
    id: 'qutb-rupture',
    question: 'Was the early Qutb already the later Qutb?',
    framing: 'From Social Justice in Islam (1949) to Milestones (1964): continuity or rupture.',
    sides: [
      { label: 'A graft, not a break', voices: 'Calvert, with Ibrahim Abu Rabi\'' },
      { label: 'Same foundations, a new frame', voices: 'Asyraf\'s Edinburgh thesis on the Zilal' },
    ],
    readings: ['deep-arg-socialjustice', 'deep-arg-milestones', 'deep-th-qutb'],
  },
  {
    id: 'states-artificial',
    question: 'Why have the Arab states been called weak and artificial?',
    framing: 'Three schools on the states that came out of the Ottoman wreck, and the thesis that answers them.',
    sides: [
      { label: 'A culture without a theory of the state', voices: 'Sharabi\'s "neopatriarchy"; Ayubi\'s state "all body and muscle"' },
      { label: 'Rent and class', voices: 'The political-economy school; the rentier-state theorists' },
      { label: 'A late-forming state', voices: 'Saouli\'s Dilemmas of Late Formation; Bellin on why authoritarian rule lasted' },
    ],
    readings: ['deep-hub-states', 'deep-arg-rentier'],
  },
  {
    id: 'asabiyya',
    question: 'Is asabiyya blood or solidarity?',
    framing: 'What Ibn Khaldun meant by the force that founds dynasties, and who gets to read him.',
    sides: [
      { label: 'Blood', voices: 'The chapter title, the womb-tie, pure lineage among the camel nomads' },
      { label: 'Solidarity, of which kinship is the strongest case', voices: '"Or what amounts to it": clientship and alliance; Alatas, "to a great extent but not exclusively" blood' },
    ],
    readings: ['deep-arg-asabiyya', 'deep-p159'],
  },
  {
    id: 'orientalism',
    question: 'Can the West know the East, and can the East know the West?',
    framing: 'Said\'s Orientalism, its critics, and the proposals to reverse the gaze.',
    sides: [
      { label: 'Knowledge as power', voices: 'Said; the postcolonial critics' },
      { label: 'Orientalism in reverse', voices: 'Sadik al-Azm (1981): praise for Said, a charge of essentialism, and harsher words for Arab intellectuals' },
      { label: 'Study the West in turn', voices: 'al-Tahtawi, "the first modern Arab Occidentalist" (Al-Omary); Hanafi\'s science of Occidentalism' },
    ],
    readings: ['deep-p41', 'deep-essay-said', 'deep-th-tahtawi', 'deep-ph-hanafi', 'deep-arg-azm'],
  },
  {
    id: 'two-nations',
    question: 'Who conceived Pakistan?',
    framing: 'Two nations or one; separation or federation.',
    sides: [
      { label: 'A road from Allahabad to Lahore', voices: 'The canonical reading: Malik, Shahid, Pakistan\'s official histories' },
      { label: 'A federal bargain that became a state', voices: 'Jalal\'s reading of Iqbal and Jinnah; Sohal; Sevea' },
      { label: 'Against Partition', voices: 'The Muslims of the "third way": Madani, Azad, the Jam\'iyyat \'Ulama-i Hind' },
    ],
    readings: ['deep-sa-sayyidahmad', 'deep-sa-allahabad', 'deep-sa-jinnah', 'deep-sa-thirdway', 'deep-sa-deoband', 'deep-sa-hub-partition'],
  },
  {
    id: 'oslo',
    question: 'Oslo: the only road, or a surrender?',
    framing: 'The 1993 Declaration of Principles and what came of it.',
    sides: [
      { label: 'The only road', voices: 'The Fatah negotiators, Qurei and Abbas; the 1993 polls, at first' },
      { label: 'A surrender', voices: 'Haidar Abdel-Shafi, Ashrawi, Edward Said, the secular left; Hamas' },
    ],
    readings: ['deep-arg-oslo', 'deep-ldr-arafat', 'deep-essay-plo', 'deep-essay-said', 'deep-essay-hamas'],
  },
  {
    id: 'revolt1936',
    question: 'Whose revolt was 1936?',
    framing: 'The Great Revolt in Palestine: a peasant uprising or a notables\' strategy.',
    sides: [
      { label: 'A national rising the notables betrayed', voices: 'Ghassan Kanafani (1972); the oral historians who trust the villagers\' memory' },
      { label: 'A campaign with a network behind it', voices: 'Steven Wagner, from the British intelligence archives' },
      { label: 'Brigandage', voices: 'Tom Bowden (1975), which both others reject' },
    ],
    readings: ['deep-essay-revolt1936', 'deep-essay-kanafani'],
  },
  {
    id: 'israel-state',
    question: 'What kind of state is Israel for its Palestinian citizens?',
    framing: 'Democracy, ethnic democracy, ethnocracy: the scholars\' argument, and the land laws beneath it.',
    sides: [
      { label: 'An ethnic democracy', voices: 'Smooha' },
      { label: 'An ethnocracy or ethnic state', voices: 'Yiftachel, Ghanem, Rouhana' },
      { label: 'A system of control', voices: 'Lustick and the studies of how the state governed its Arab citizens' },
    ],
    readings: ['deep-essay-citizens48', 'deep-essay-landlaw', 'deep-arg-pessoptimist'],
  },
  {
    id: 'hamas-change',
    question: 'Did Hamas change in 2017?',
    framing: 'The 1988 charter and the 2017 document, read clause by clause.',
    sides: [
      { label: 'A real change', voices: 'Khaled Hroub, Mohammed Ayoob, Joas Wagemakers' },
      { label: 'No change', voices: 'Netanyahu and other critics' },
      { label: 'The charter still stands', voices: 'Jean-François Legrain: it was never formally repealed' },
    ],
    readings: ['deep-essay-hamas'],
  },
  {
    id: 'feminism-tradition',
    question: 'Can the tradition be read for women\'s equality?',
    framing: 'Islamic feminism: rereading the Qur\'an and hadith from within, against critics on several sides.',
    sides: [
      { label: 'Yes, by rereading the sources', voices: 'Amina Wadud and Asma Barlas on the Qur\'an; Fatima Mernissi on the hadith' },
      { label: 'The defence of the old order', voices: 'Mawdudi\'s Purdah, the most influential defence of seclusion' },
      { label: 'The law\'s structure is the problem', voices: 'Kecia Ali on the jurists\' model of marriage' },
    ],
    readings: ['deep-tr-gender', 'deep-th-wadud', 'deep-th-mernissi', 'deep-sa-maududi'],
  },
  {
    id: 'quran-history',
    question: 'Can the Qur\'an be read historically?',
    framing: 'Occasions of revelation, the created Qur\'an, and modern hermeneutics.',
    sides: [
      { label: 'Read it in its history', voices: 'Fazlur Rahman\'s "double movement"; Abu Zayd; Arkoun; Mahmud Muhammad Taha' },
      { label: 'Historicising goes too far', voices: 'al-Azhar and the Algerian faculties; Taha Abd al-Rahman; Saba Mahmood; Abdal-Hakim Murad' },
    ],
    readings: ['deep-tr-quran', 'deep-th-abuzayd', 'deep-th-wadud'],
  },
  {
    id: 'wilaya',
    question: 'Should the jurist rule?',
    framing: 'Khomeini\'s guardianship of the jurist and its Shi\'i critics.',
    sides: [
      { label: 'Yes, in the Imam\'s absence', voices: 'Khomeini\'s Najaf lectures; the 1979 constitution; his 1988 "absolute" guardianship' },
      { label: 'No, or not this way', voices: 'al-Khu\'i and the quietists of Najaf; Montazeri; Kadivar; Fadlallah' },
    ],
    readings: ['deep-arg-wilaya', 'deep-ph-soroush', 'deep-essay-shariati'],
  },
  {
    id: 'kawakibi-alfieri',
    question: 'Was The Nature of Despotism borrowed?',
    framing: 'Al-Kawakibi and Alfieri\'s Della tirannide; nationalist or reformer.',
    sides: [
      { label: 'A crib of Alfieri', voices: 'Sylvia Haim (1962)' },
      { label: 'His own learning, with Alfieri named', voices: 'al-Kawakibi cites Alfieri by name; Rida and al-\'Aqqad on his reading in Turkish and Arabic' },
    ],
    readings: ['deep-arg-tabai', 'deep-essay-nationalism'],
  },
];
