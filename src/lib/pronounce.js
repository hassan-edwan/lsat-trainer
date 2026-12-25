/**
 * How the read-aloud voice says Arabic words written in Latin letters.
 *
 * The readings spell Arabic in scholarly transliteration (Muḥammad, ʿaṣabiyya, Qurʾān, al-Dīn). Left to the
 * English voice's own rules those come out as English guesses, so each one is turned into phonemes here, by the
 * regular rules of the transliteration: long vowels long, ḥ ʿ q kh gh as Arabic sounds the voice can make, the
 * article assimilated before "sun" letters, and the stress where Arabic puts it. Sounds English lacks are said
 * the way English speakers say them (Khaldūn → kal-DOON).
 *
 * The phonemes go to the voice wrapped in ⟪ ⟫ (see tts.worker.js). Only the Kokoro model's own phoneme symbols are
 * used, so nothing is dropped. Sanskrit and other Indic transliteration (ś, ṛ, ṃ, c without h …) is left alone.
 */

// Marks that only Arabic-style transliteration uses (Sanskrit shares ā ī ū ṣ ṭ ḍ, so those alone don't decide).
const ARABIC_MARK = /[ḥḤʿʾʻʼẓẒṯḏġḫ]|(?:^|-)(?:al|el|ad|an|ar|as|ash|at|az|adh|ath)-|q[āa]|kh|gh|dh|aw\b|ay\b/;
/** True if a text is mostly about Sanskrit or Pali (its transliteration shares ā ī ū ṣ ṭ ḍ with Arabic's). */
export const isIndicText = (t) => (t.match(/[śṛṃṅṇñŚṚṂ]/g) || []).length >= 4;
const MARKED = /[āīūēōḥḍṣṭẓṯḏġḫšʿʾʻʼĀĪŪḤḌṢṬẒ]/;

/** True if `w` (one word, possibly hyphenated) is Arabic-style transliteration that we should pronounce. */
export function isArabicTranslit(w, { indic = false } = {}) {
  if (!MARKED.test(w)) return false;
  const lw = w.toLowerCase();
  if (/[śṛṃṅñṇ]/.test(lw)) return false;
  if (/(?:^|[^sckzg])c(?!h)/.test(lw)) return false; // Sanskrit c (Cārvāka)
  if (indic) return /[ḥʿʾʻʼẓṯḏġḫ]|(?:^|-)al-/.test(lw); // only marks Sanskrit transliteration never uses
  if (ARABIC_MARK.test(lw)) return true;
  // Only long vowels or dotted s/t/d: Arabic too, unless the reading is about Sanskrit texts.
  return !indic && /[āīūṣṭḍ]/.test(lw);
}

const SUN = new Set(['t', 'θ', 'd', 'ð', 'ɾ', 'z', 's', 'ʃ', 'l', 'n']);

/** Letters → units: {c: phoneme, back?} for consonants, {v: phoneme, long} for vowels. */
function units(s) {
  const out = [];
  const t = s.toLowerCase().normalize('NFC').replace(/[ʻ‘’']/g, 'ʾ').replace(/ʼ/g, 'ʾ');
  for (let i = 0; i < t.length; i += 1) {
    const two = t.slice(i, i + 2);
    const C = (c, back = false) => out.push({ c, back });
    const V = (v, long = false) => out.push({ v, long });
    if (two === 'kh') { C('χ', true); i += 1; continue; }
    if (two === 'gh') { C('ɣ', true); i += 1; continue; }
    if (two === 'sh') { C('ʃ'); i += 1; continue; }
    if (two === 'th') { C('θ'); i += 1; continue; }
    if (two === 'dh') { C('ð'); i += 1; continue; }
    if (two === 'ch') { C('ʧ'); i += 1; continue; }
    if (two === 'zh') { C('ʒ'); i += 1; continue; }
    const ch = t[i];
    switch (ch) {
      case 'a': V('a'); break;
      case 'ā': case 'â': V('a', true); break;
      case 'i': V('i'); break;
      case 'ī': case 'î': V('i', true); break;
      case 'u': V('u'); break;
      case 'ū': case 'û': V('u', true); break;
      case 'e': V('e'); break;
      case 'ē': V('e', true); break;
      case 'o': V('o'); break;
      case 'ō': V('o', true); break;
      case 'b': C('b'); break; case 't': C('t'); break; case 'ṭ': C('t', true); break; case 'ṯ': C('θ'); break;
      case 'j': C('ʒ'); break; case 'ḥ': C('h', true); break; case 'ḫ': C('χ', true); break; case 'd': C('d'); break;
      case 'ḍ': C('d', true); break; case 'ḏ': C('ð'); break; case 'r': C('ɾ', true); break; case 'z': C('z'); break;
      case 'ẓ': C('ð', true); break; case 's': C('s'); break; case 'ṣ': C('s', true); break; case 'š': C('ʃ'); break;
      case 'ʿ': C('ʔ', true); break; case 'ʾ': C('ʔ'); break; case 'ġ': C('ɣ', true); break; case 'f': C('f'); break;
      case 'q': C('q', true); break; case 'k': C('k'); break; case 'l': C('l'); break; case 'm': C('m'); break;
      case 'n': C('n'); break; case 'h': C('h'); break; case 'w': C('w'); break; case 'y': C('j'); break;
      case 'p': C('p'); break; case 'v': C('v'); break; case 'g': C('ɡ'); break; case 'ž': C('ʒ'); break;
      case 'č': C('ʧ'); break; case 'x': C('χ', true); break; case 'c': C('k'); break;
      default: break; // anything else (digits, stray marks) is not spoken
    }
  }
  return out;
}

const vowelIPA = (u, back) => {
  if (u.v === 'a') return u.long ? 'ɑː' : (back ? 'ɑ' : 'æ');
  if (u.v === 'i') return u.long ? 'iː' : 'ɪ';
  if (u.v === 'u') return u.long ? 'uː' : 'ʊ';
  if (u.v === 'e') return u.long ? 'eː' : 'ɛ';
  return u.long ? 'oː' : 'o';
};

/** Phonemes for one transliterated word (no hyphens), with Arabic stress. */
function wordIPA(w) {
  let us = units(w);
  // Word-final hamza after a vowel is not heard; a word-initial ʿ/ʾ before a vowel is a soft onset.
  if (us.length > 1 && us.at(-1).c === 'ʔ' && us.at(-2).v) us.at(-1).silent = true;
  // ay / aw before a consonant or at the end are diphthongs.
  const seq = [];
  for (let i = 0; i < us.length; i += 1) {
    const u = us[i], n = us[i + 1], nn = us[i + 2];
    if (u.v === 'a' && !u.long && n && (n.c === 'j' || n.c === 'w') && (!nn || nn.c)) {
      seq.push({ v: n.c === 'j' ? 'aɪ' : 'aʊ', long: true, diph: true }); i += 1; continue;
    }
    seq.push(u);
  }
  // Syllables: each vowel with the consonant before it as onset; the rest are codas of the syllable before.
  const syl = [];
  let pendingOnset = [];
  for (let i = 0; i < seq.length; i += 1) {
    const u = seq[i];
    if (u.v) {
      const onset = pendingOnset.length ? [pendingOnset.pop()] : [];
      if (pendingOnset.length) { if (syl.length) syl.at(-1).coda.push(...pendingOnset); else onset.unshift(...pendingOnset); }
      pendingOnset = [];
      syl.push({ onset, v: u, coda: [] });
    } else pendingOnset.push(u);
  }
  if (pendingOnset.length) { if (syl.length) syl.at(-1).coda.push(...pendingOnset); else return pendingOnset.map((x) => x.c).join(''); }
  if (!syl.length) return '';
  const heavy = (s) => s.v.long || s.coda.length > 0;
  const superheavy = (s) => (s.v.long && s.coda.length > 0) || s.coda.length > 1;
  let st;
  const n = syl.length;
  if (n === 1) st = 0;
  else if (superheavy(syl[n - 1])) st = n - 1;
  else if (heavy(syl[n - 2]) || n === 2) st = n - 2;
  else st = n - 3;
  // Written the way the voice's English phonemes are: the stress mark right before the stressed vowel, unstressed
  // short vowels reduced as English reduces them, no doubled consonants, and dʒ/tʃ for j/ch.
  const out = syl.map((sy, i) => {
    const stressed = i === st, last = i === syl.length - 1;
    const nextOnset = syl[i + 1]?.onset[0]?.c;
    let v;
    // Heavy letters (the emphatics, q, kh, gh, r, ʿ, ḥ) next to a vowel keep it back and open.
    const heavy = [...sy.onset, ...sy.coda].some((c) => c.back) || (syl[i + 1]?.onset[0]?.back ?? false);
    if (sy.v.diph) v = sy.v.v;
    else if (sy.v.v === 'a' && sy.v.long) v = heavy ? 'ɑː' : 'æː'; // Levantine: ā leans forward unless a heavy letter is by it
    else if (sy.v.v === 'a' && last && !sy.coda.length && i > 0) v = sy.onset.some((c) => c.back) ? 'ɑ' : 'e'; // -a → -e (khalīfe, muqaddime), not after heavy letters (sharīʿa, nahḍa)
    else if (sy.v.v === 'a') v = stressed ? (sy.coda.length ? 'æ' : heavy ? 'ɑː' : 'æ') : (sy.coda.length || i === 0 ? 'æ' : 'ə');
    else if (sy.v.v === 'i') v = sy.v.long || (sy.coda[0]?.c === 'j') || (nextOnset === 'j' && !sy.coda.length) ? 'iː' : last && !sy.coda.length ? 'i' : 'ɪ';
    else if (sy.v.v === 'u') v = sy.v.long || sy.coda[0]?.c === 'w' ? 'uː' : 'ʊ';
    else if (sy.v.v === 'e') v = sy.v.long ? 'eɪ' : 'ɛ';
    else v = sy.v.long ? 'oʊ' : 'ɔ';
    const coda = sy.coda.filter((c) => !c.silent && !(v === 'iː' && c.c === 'j') && !(v === 'uː' && c.c === 'w'));
    return { onset: sy.onset.map((c) => c.c), v: (stressed ? 'ˈ' : '') + v, coda: coda.map((c) => c.c) };
  });
  // Doubled consonants (Muḥammad, ʿaṣabiyya) are said once.
  for (let i = 0; i < out.length - 1; i += 1) {
    const a = out[i].coda, b = out[i + 1].onset;
    if (a.length && b.length && a.at(-1) === b[0]) a.pop();
  }
  return out.map((x) => x.onset.join('') + x.v + x.coda.join('')).join('').replace(/ʤ/g, 'dʒ').replace(/ʧ/g, 'tʃ')
;
}

const ARTICLE = /^(?:a|e)([ltdrnsz]|sh|th|dh)$/i;
const ABU_IBN = /^(?:ibn|bin|bint|abu|abū|abi|abī|umm|bani|banū|banu|dhu|dhū)$/i;

/**
 * Phonemes for a transliterated word, which may be hyphenated (al-Dīn, ʿAbd al-Raḥmān's pieces, Ibn-e …).
 * Returns '' if nothing speakable is left.
 */
export function arabicIPA(word) {
  let w = word.replace(/[“”"()[\]{}.,;:!?]/g, '');
  let suffix = '';
  const poss = w.match(/^(.*?)[’']s$/);
  if (poss) w = poss[1];
  const parts = w.split(/[-‐]/).filter(Boolean);
  const out = [];
  for (let i = 0; i < parts.length; i += 1) {
    const p = parts[i];
    const art = p.match(ARTICLE);
    if (art && i < parts.length - 1) {
      // The article: al-, and before a sun letter the l takes that letter's sound (al-Dīn → ad-dīn).
      const next = units(parts[i + 1]).find((u) => u.c || u.v);
      const sun = next?.c && SUN.has(next.c);
      out.push(sun ? `ə${next.c === 'ɾ' ? 'ɹ' : next.c}` : 'æl');
      continue;
    }
    const ipa = ABU_IBN.test(p) ? wordIPA(p).replace('ˈ', '').replace(/ʊ$/, 'uː') : wordIPA(p);
    if (ipa) out.push(ipa);
  }
  // As a careful English speaker says Arabic names: the English voice garbles sounds outside English, so kh and
  // q become k, gh becomes g, ʿ and hamza are not voiced, and r is the English r. Vowel length and stress stay.
  // Classical consonants are kept (χ kh, ɣ gh, q, ʔ for ʿayn and hamza); the voice has no ħ or ʕ, so ḥ is a breathy h
  // and ʿayn a catch in the throat. r is smooth, never rolled.
  const ipa = out.join(' ').replace(/ɾ/g, 'ɹ')
    .replace(/(^|\s|ˈ)(?=\s|$)/g, '$1').trim()
    // Where a silent ʿ left two vowels side by side, they run together.
    .replace(/ɪ(ˈ?)iː/g, '$1iː').replace(/ʊ(ˈ?)uː/g, '$1uː').replace(/[əæ](ˈ?)ɑː/g, '$1ɑː');
  if (poss && ipa) suffix = /[sʃzʒ]$/.test(ipa) ? 'ɪz' : /[ptkfθ]$/.test(ipa) ? 's' : 'z';
  return ipa + suffix;
}

/**
 * The pronunciation-marked text for the voice: every Arabic transliteration in `text` becomes ⟪phonemes⟫.
 * `lexicon` (optional Map: plain lower-case form → transliterated form) lets a name spelled plainly in one place
 * ("Khaldun") borrow the pronunciation of its transliterated spelling elsewhere in the same reading ("Khaldūn").
 */
export function markPronunciation(text, lexicon, opts = {}) {
  // Foreign phrases first (sui generis, raison d'être), then word by word outside what is already marked.
  let t = opts.foreign ? markForeignPhrases(text, opts.foreign) : text;
  return t.split(/(⟪[^⟫]*⟫)/).map((part) => (part.startsWith('⟪') ? part : markWords(part, lexicon, opts))).join('');
}

let phraseRe = null, phraseFor = null;
function markForeignPhrases(text, foreign) {
  if (phraseFor !== foreign) {
    phraseFor = foreign;
    const multi = Object.keys(foreign).filter((k) => /[\s'’-]/.test(k)).sort((a, b) => b.length - a.length);
    phraseRe = multi.length ? new RegExp(`(?<![\\p{L}])(${multi.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/'/g, "['’]")).join('|')})(?![\\p{L}])`, 'giu') : null;
  }
  if (!phraseRe) return text;
  return text.replace(phraseRe, (m) => {
    const ph = foreign[m.toLowerCase().replace(/’/g, "'")];
    return ph ? `⟪${ph}⟫` : m;
  });
}

function markWords(text, lexicon, opts) {
  const foreign = opts.foreign;
  return text.replace(/[\p{L}ʿʾʻʼ’'‘-]+/gu, (tok, off) => {
    const core = tok.replace(/^[‘’'-]+|[-]+$/g, '');
    if (!core) return tok;
    let form = null;
    if (foreign) {
      const base = core.replace(/[’']s$/, '');
      const ph = foreign[base.toLowerCase()];
      if (ph && !isArabicTranslit(core, opts)) {
        const lead = tok.slice(0, tok.indexOf(core)), trail = tok.slice(tok.indexOf(core) + core.length);
        return `${lead}⟪${ph}${base !== core ? 'z' : ''}⟫${trail}`;
      }
    }
    if (isArabicTranslit(core, opts)) form = core;
    // "Said" capitalized mid-sentence is the name (Edward Said → Saʿīd); the verb is lowercase there.
    else if (/^Said(['’]s)?$/.test(core) && (opts.saidName || /[\p{L},;]\s*$/u.test(text.slice(0, off)))) form = `Saʿīd${core.slice(4)}`;
    else if (lexicon && /^\p{Lu}/u.test(core) && core.length >= 4 && !COMMON.has(core.toLowerCase())) {
      const base = core.replace(/[’']s$/, '');
      const hit = lexicon.get(plainKey(base));
      if (hit) form = hit + (base !== core ? core.slice(base.length) : '');
    }
    if (!form) return tok;
    const ipa = arabicIPA(form);
    if (!ipa) return tok;
    const lead = tok.slice(0, tok.indexOf(core)), trail = tok.slice(tok.indexOf(core) + core.length);
    return `${lead}⟪${ipa}${opts.tag ? `¦${form}` : ''}⟫${trail}`;
  });
}

export const plainKey = (w) => w.normalize('NFD').replace(/\p{M}/gu, '').replace(/[ʿʾʻʼ’'‘]/g, '').toLowerCase();

/** Transliterated names in a text, keyed by their plain spelling, for markPronunciation's lexicon. */
export function buildLexicon(texts, opts = {}) {
  const lex = new Map();
  for (const t of texts) {
    for (const m of t.matchAll(/[\p{L}ʿʾʻʼ’'‘-]+/gu)) {
      const w = m[0].replace(/^[‘’'-]+|[-]+$/g, '').replace(/[’']s$/, '');
      if (/^\p{Lu}/u.test(w.replace(/^[ʿʾ]/, '')) && isArabicTranslit(w, opts)) {
        const k = plainKey(w);
        if (!lex.has(k)) lex.set(k, w);
      }
    }
  }
  return lex;
}

// Capitalised words that a plain spelling of an Arabic name could collide with: leave these to the English voice.
const COMMON = new Set('said this that there their these those then when what which while with will would after before about above again also among many most much other over such than under where whose islam islamic arab arabic arabia muslim muslims allah quran koran sunni shia baghdad cairo egypt syria iraq damascus mecca medina beirut'.split(' '));

/* ---- Transliteration → Arabic script, fully voweled, so the device's Arabic voice can say a name exactly
 * (Khaldūn → خَلْدُون, al-Ghazālī → الغَزَالِي, khalīfa → خَلِيفَة). ---- */
const SCRIPT = {
  b: 'ب', t: 'ت', ṯ: 'ث', th: 'ث', j: 'ج', ǧ: 'ج', ḥ: 'ح', kh: 'خ', ḫ: 'خ', x: 'خ', d: 'د', ḏ: 'ذ', dh: 'ذ', r: 'ر', z: 'ز',
  s: 'س', sh: 'ش', š: 'ش', ṣ: 'ص', ḍ: 'ض', ṭ: 'ط', ẓ: 'ظ', ʿ: 'ع', gh: 'غ', ġ: 'غ', f: 'ف', q: 'ق', k: 'ك', c: 'ك',
  l: 'ل', m: 'م', n: 'ن', h: 'ه', w: 'و', y: 'ي', ʾ: 'ء', p: 'ب', v: 'ف', g: 'ج', ž: 'ج', zh: 'ج', ch: 'ش',
};
const SHORT = { a: 'َ', i: 'ِ', u: 'ُ', e: 'ِ', o: 'ُ' };
const LONG = { ā: 'a', â: 'a', ī: 'i', î: 'i', ū: 'u', û: 'u', ē: 'i', ō: 'u' };
const SUN_SCRIPT = new Set(['ت', 'ث', 'د', 'ذ', 'ر', 'ز', 'س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ل', 'ن']);

function scriptTokens(w) {
  const t = w.toLowerCase().normalize('NFC').replace(/[ʻ‘’'ʼ]/g, 'ʾ');
  const out = [];
  for (let i = 0; i < t.length; i += 1) {
    const two = t.slice(i, i + 2);
    if (SCRIPT[two] && two.length === 2 && /^(th|kh|dh|sh|gh|zh|ch)$/.test(two)) { out.push({ c: SCRIPT[two] }); i += 1; continue; }
    const ch = t[i];
    if (SHORT[ch]) out.push({ v: ch === 'e' ? 'i' : ch === 'o' ? 'u' : ch });
    else if (LONG[ch]) out.push({ v: LONG[ch], long: true });
    else if (SCRIPT[ch]) out.push({ c: SCRIPT[ch] });
  }
  return out;
}

function scriptWord(w) {
  const tk = scriptTokens(w);
  let s = '';
  for (let i = 0; i < tk.length; i += 1) {
    const x = tk[i], prev = tk[i - 1], next = tk[i + 1];
    if (x.v) {
      if (!prev || !prev.c) {
        // A vowel with no consonant before it sits on a hamza (or after one, between vowels).
        if (!prev) s += x.long ? (x.v === 'a' ? 'آ' : x.v === 'i' ? 'إِي' : 'أُو') : x.v === 'i' ? 'إِ' : `أ${SHORT[x.v]}`;
        else s += x.long ? (x.v === 'a' ? 'ا' : x.v === 'i' ? 'ي' : 'و') : '';
        continue;
      }
      s += SHORT[x.v];
      if (!x.long && x.v === 'i' && i === tk.length - 1 && tk.length > 2) s += 'ي'; // ʿAli → عَلِي
      if (x.long) s += x.v === 'a' ? 'ا' : x.v === 'i' ? 'ي' : 'و';
      continue;
    }
    let c = x.c;
    if (c === 'ء') { // hamza takes its seat from the vowels around it
      const vs = [prev?.v, next?.v];
      c = !next ? 'ء' : vs.includes('i') ? 'ئ' : vs.includes('u') ? 'ؤ' : 'أ';
      if (!prev && next?.v === 'i') c = 'إ';
      if (next?.v === 'a' && next.long && c === 'أ') { s += 'آ'; i += 1; continue; } // Qurʾān → قُرْآن
    }
    const last = i === tk.length - 1;
    // Final short -a after a consonant: the feminine ending (khalīfa → خَلِيفَة).
    if (next && next.v === 'a' && !next.long && i + 1 === tk.length - 1 && tk.length > 3) { s += `${c}َة`; i += 1; continue; }
    if (next && next.c === x.c) { // doubled: one letter with a shadda
      s += `${c}ّ`;
      i += 1;
      const n2 = tk[i + 1];
      if (n2 && n2.v === 'a' && !n2.long && i + 1 === tk.length - 1 && tk.length > 3) { s += 'َة'; i += 1; }
      continue;
    }
    s += c;
    if (!last && next && next.c) s += 'ْ';
  }
  return s;
}

/** Arabic script for a transliterated name or phrase, or '' if it can't be written. */
export function toArabicScript(form) {
  const words = form.replace(/['’]s$/, '').split(/\s+/).filter(Boolean);
  const out = [];
  for (const w of words) {
    const parts = w.split('-').filter(Boolean);
    let s = '';
    for (let k = 0; k < parts.length; k += 1) {
      const p = parts[k];
      if (/^(al|el|ul|il|an|ar|as|ash|at|ad|az|adh|ath|aṣ|aḍ|aṭ|aẓ|ad-|an-)$/i.test(p) && k < parts.length - 1) {
        // The article: written ال, and a sun letter after it takes a shadda.
        const rest = scriptWord(parts[k + 1]);
        const first = rest[0];
        s += `ال${SUN_SCRIPT.has(first) ? first + 'ّ' + rest.slice(1) : rest}`;
        k += 1;
      } else s += scriptWord(p);
    }
    if (s) out.push(s);
  }
  return out.join(' ');
}

/* ---- Voweled Arabic script → phonemes for Nabra (Kokoro trained on Arabic), which has ʕ and ħ: classical
 * consonants, j as Levantine ʒ, a dark a by the emphatic letters, a pausal -ah for tāʾ marbūṭa. ---- */
const NC = { 'ب': 'b', 'ت': 't', 'ث': 'θ', 'ج': 'ʒ', 'ح': 'ħ', 'خ': 'χ', 'د': 'd', 'ذ': 'ð', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 'ʃ',
  'ص': 's', 'ض': 'd', 'ط': 't', 'ظ': 'ð', 'ع': 'ʕ', 'غ': 'ɣ', 'ف': 'f', 'ق': 'q', 'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n', 'ه': 'h',
  'و': 'w', 'ي': 'j', 'ء': 'ʔ', 'أ': 'ʔ', 'إ': 'ʔ', 'ؤ': 'ʔ', 'ئ': 'ʔ' };
const NEMPH = new Set([...'صضطظقخغ']);
const NV = { 'َ': 'a', 'ِ': 'i', 'ُ': 'u' };
function nabraWord(w) {
  if (w.startsWith('ال') && w.length > 3) {
    const rest = w.slice(2);
    return (rest.slice(1, 3).includes('ّ') ? 'ʔa' : 'ʔal') + nabraWord(rest);
  }
  const seq = [];
  const marked = (k) => k < w.length && 'َُِّ'.includes(w[k]);
  for (let i = 0; i < w.length; i += 1) {
    const ch = w[i], last = seq.at(-1);
    if (ch === 'ا' && last?.v === 'a') last.long = true;
    else if (ch === 'ا' && i === 0) seq.push({ c: 'ʔ' }, { v: 'a' });
    else if (ch === 'ي' && last?.v === 'i' && !marked(i + 1)) last.long = true;
    else if (ch === 'و' && last?.v === 'u' && !marked(i + 1)) last.long = true;
    else if (ch === 'آ') seq.push({ c: 'ʔ' }, { v: 'a', long: true });
    else if (ch === 'ة') seq.push({ c: 'h' });
    else if (ch === 'ّ') { let j = seq.length - 1; while (j >= 0 && !seq[j].c) j -= 1; if (j >= 0) seq.splice(j, 0, { ...seq[j] }); }
    else if (NV[ch]) seq.push({ v: NV[ch] });
    else if (NC[ch]) seq.push({ c: NC[ch], e: NEMPH.has(ch) });
  }
  const vids = seq.map((x, k) => (x.v ? k : -1)).filter((k) => k >= 0);
  const heavy = (n) => { const k = vids[n], a = seq[k + 1], b = seq[k + 2]; return seq[k].long || (a?.c && (!b || b.c)); };
  const m = vids.length;
  let st = 0;
  if (m >= 2) st = heavy(m - 2) || m === 2 ? m - 2 : Math.max(0, m - 3);
  if (m >= 1 && seq[vids[m - 1]].long && vids[m - 1] + 1 < seq.length) st = m - 1;
  let out = '';
  seq.forEach((x, k) => {
    if (x.c) { out += x.c; return; }
    if (m > 1 && vids.indexOf(k) === st) {
      const j = k > 0 && seq[k - 1].c ? out.length - seq[k - 1].c.length : out.length;
      out = `${out.slice(0, j)}ˈ${out.slice(j)}`;
    }
    const near = (seq[k - 1]?.c && seq[k - 1].e) || (seq[k + 1]?.c && seq[k + 1].e);
    out += (x.v === 'a' && near ? 'ɑ' : x.v) + (x.long ? 'ː' : '');
  });
  return out;
}
/** Nabra phonemes for a transliterated name (via its Arabic spelling). */
export function nabraIPA(form) {
  const script = toArabicScript(form);
  return script ? script.split(/\s+/).map(nabraWord).join(' ') : '';
}
