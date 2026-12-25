#!/usr/bin/env python3
"""Builds src/data/foreignLexicon.js: how the read-aloud voice says the French, Latin, German, Turkish, Spanish,
Italian and other non-English words in the deep readings (Césaire, raison d'être, sui generis, Nöldeke, Atatürk).

The voice's own phonemizer knows only English, so these are made here, once, with espeak-ng in each word's own
language, then fitted to the voice's phoneme set the way an English speaker says them (no rolled or uvular r,
French u as "oo"). Needs espeak-ng and the wordfreq package (pip install wordfreq). Run after the readings change:

    python3 scripts/build-foreign.py
"""
import json
import re
import subprocess
import unicodedata
from collections import Counter
from pathlib import Path

from wordfreq import zipf_frequency as zf

ROOT = Path(__file__).resolve().parent.parent
DEEP = ROOT / 'public/samples/deep-readings.json'
OUT = ROOT / 'src/data/foreignLexicon.js'

# The voice's phoneme set (Kokoro's vocabulary).
VOCAB = set(' !"$(),.:;?AIOQSTWYabcdefhijklmnopqrstuvwxyzæçðøŋœɐɑɒɔɕɖəɚɛɜɟɡɣɤɥɨɪɯɰɲɳɴɸɹɻɽɾʁʂʃʈʊʋʌʎʒʔʝʣʤʥʦʧʨʰʲˈˌː̃βθχᵊᵝᵻ—“”…')

# Latin phrases worth saying as Latin, and French ones as French (the common English loans are left to the voice).
LATIN = ['sui generis', 'terra nullius', 'ex nihilo', 'mutatis mutandis', 'sine qua non', 'a priori', 'a posteriori',
         'ipso facto', 'magnum opus', 'de novo', 'ad hominem', 'cogito', 'ergo sum', 'translatio imperii',
         'translatio studii', 'imperium', 'res publica', 'jus gentium', 'ius gentium', 'casus belli', 'raison',
         'pax romana', 'pax britannica', 'pax americana', 'dominium', 'auctoritas', 'potestas', 'virtus', 'fortuna',
         'libido dominandi', 'summum bonum', 'tabula rasa', 'ex cathedra', 'lex talionis', 'in extremis',
         'reductio ad absurdum', 'modus vivendi', 'modus operandi', 'deus ex machina', 'homo economicus',
         'homo sacer', 'res nullius', 'uti possidetis', 'jus ad bellum', 'jus in bello', 'mare liberum',
         'mare clausum', 'civitas', 'polis', 'amor fati', 'memento mori', 'cui bono', 'quid pro quo']
FRENCH = ["raison d'être", 'mission civilisatrice', 'longue durée', 'ancien régime', 'ressentiment', 'bricolage',
          'laïcité', 'évolués', 'évolué', 'négritude', 'francophonie', 'pieds-noirs', 'pied-noir', 'colons',
          'indigènes', 'harkis', 'mise en abyme', 'fin de siècle', 'belle époque', 'avant-garde', 'esprit de corps',
          'coup de grâce', 'nouveau roman', 'bien-pensant', 'droits de l’homme', 'droits de l\'homme',
          'Code de l’indigénat', 'Code de l\'indigénat', 'Front de libération nationale', 'Armée de libération nationale',
          'les damnés de la terre', 'Les Damnés de la Terre', 'Peau noire, masques blancs', 'différance',
          'écriture', 'jouissance', 'flâneur', 'parole', 'langue', 'habitus', 'doxa', 'Aufhebung', 'Geist',
          'Dasein', 'Weltanschauung', 'Zeitgeist', 'Bildung', 'Volk', 'Verstehen', 'Gemeinschaft', 'Gesellschaft',
          'Sonderweg', 'Realpolitik', 'Lebensraum', 'Ostpolitik', 'Wissenschaft', 'Kulturkampf']
GERMAN_WORDS = {'Aufhebung', 'Geist', 'Dasein', 'Weltanschauung', 'Zeitgeist', 'Bildung', 'Volk', 'Verstehen',
                'Gemeinschaft', 'Gesellschaft', 'Sonderweg', 'Realpolitik', 'Lebensraum', 'Ostpolitik', 'Wissenschaft',
                'Kulturkampf'}

ARABIC_MARK = re.compile(r'[ḥḤʿʾʻʼẓẒṯḏġḫāīūĀĪŪṣṭḍṢṬḌ]')
INDIC = re.compile(r'[śṛṃṅṇñŚṚṂ]')


def espeak(text, lang):
    out = subprocess.run(['espeak-ng', '-q', '--ipa', '-v', lang, text], capture_output=True, text=True).stdout
    return ' '.join(out.split())


def fit(ipa, lang):
    """espeak IPA → the voice's phonemes, as an English speaker would say the word."""
    s = re.sub(r'\([a-z-]+\)', '', ipa)  # language-switch marks
    s = s.replace('ʁ', 'ɹ').replace('ʀ', 'ɹ').replace('r', 'ɹ').replace('ɾ', 'ɹ')
    s = s.replace('ʏ', 'ʊ').replace('ɐ', 'ə').replace('x', 'k').replace('ʎ', 'lj').replace('ɲ', 'nj')
    s = s.replace('β', 'v').replace('ʝ', 'j').replace('ɣ', 'ɡ').replace('ʰ', '').replace('ɫ', 'l').replace('ɟ', 'ɡ')
    if lang.startswith('fr'):
        s = s.replace('y', 'uː').replace('ø', 'ɜː').replace('œ', 'ɜː')
    else:
        s = s.replace('y', 'uː').replace('ø', 'ɜː').replace('œ', 'ɜː').replace('ɯ', 'ɪ')
    s = s.replace('ːː', 'ː')
    s = ''.join(ch for ch in unicodedata.normalize('NFC', s) if ch in VOCAB or ch == '\u0303')
    s = re.sub(r'\s+', ' ', s).strip()
    if lang.startswith('fr') and 'ˈ' not in s and s:
        # French stress falls on the last vowel of the phrase.
        m = list(re.finditer(r'[aeiouɑɛɔəɪʊæɜ]', s))
        if m:
            k = m[-1].start()
            while k > 0 and s[k - 1] not in ' aeiouɑɛɔəɪʊæɜː\u0303':
                k -= 1
            s = s[:k] + 'ˈ' + s[k:]
    return s


def lang_of(word):
    """The likeliest language of a word with letters English doesn't use, or None."""
    w = word.lower()
    if re.search(r'[şğı]', w):
        return 'tr'
    cands = []
    if re.search(r'[çèêëàâîïôûùœÿ]', w):
        cands += ['fr']
    if re.search(r'[äöüß]', w):
        cands += ['de', 'tr']
    if re.search(r'ñ', w):
        cands += ['es']
    if re.search(r'[ãõ]', w):
        cands += ['pt']
    if re.search(r'[áíóúé]', w):
        cands += ['fr', 'es', 'pt', 'it', 'hu', 'is', 'cs']
    if re.search(r'[őű]', w):
        cands += ['hu']
    if re.search(r'[ðþ]', w):
        cands += ['is']
    if re.search(r'[ćčšžđ]', w):
        cands += ['hr', 'cs', 'pl']
    if re.search(r'[łńśźż]', w):
        cands += ['pl']
    if not cands:
        return None
    seen = list(dict.fromkeys(cands))
    best = max(seen, key=lambda l: zf(w, l))
    return best if zf(w, best) > 0 else seen[0]


def main():
    data = json.load(open(DEEP))
    texts = [s['passages'][0]['title'] + '\n' + s['passages'][0]['text'] for s in data['tests'][0]['sections']]
    words = Counter()
    caps = Counter()
    for t in texts:
        if len(INDIC.findall(t)) >= 4:
            continue
        for w in re.findall(r"[A-Za-zÀ-ÖØ-öø-ÿĀ-žŒœßıİşŞğĞ]+(?:-[A-Za-zÀ-ÖØ-öø-ÿĀ-žŒœßıİşŞğĞ]+)*", t):
            if ARABIC_MARK.search(w) or INDIC.search(w):
                continue
            if re.search(r'[À-ÖØ-öø-ÿĀ-žŒœßıİşŞğĞ]', w):
                words[w] += 1
            elif w[0].isupper() and len(w) > 3:
                caps[w] += 1
    lex = {}
    # Words with non-English letters, in their language.
    for w, n in words.items():
        lang = lang_of(w)
        if not lang:
            continue
        ph = fit(espeak(w, lang), lang)
        if ph:
            lex[w.lower()] = ph
    # Plainly spelled French names and words (Foucault, Bourdieu, Boumedienne): rare in English, common in French.
    for w, n in caps.items():
        lw = w.lower()
        en, fr = zf(lw, 'en'), zf(lw, 'fr')
        if lw in lex or en >= 3.2 or fr < en + 0.4:
            continue
        if not re.search(r'(eau|aux|oux|ault|ieu|eux|ois|ais|ière|ier|court|ville|ette|elle|oir|ouche|ou)', lw):
            continue
        ph = fit(espeak(w, 'fr'), 'fr')
        if ph:
            lex[lw] = ph
    # Set phrases, where they occur.
    alltext = '\n'.join(texts).lower()
    for ph_text in LATIN:
        if ph_text.lower() in alltext:
            lex[ph_text.lower()] = fit(espeak(ph_text, 'la'), 'la')
    for ph_text in FRENCH:
        if ph_text.lower() in alltext:
            lang = 'de' if ph_text in GERMAN_WORDS else 'fr'
            lex[ph_text.lower().replace('’', "'")] = fit(espeak(ph_text, lang), lang)
    lex = {k: v for k, v in sorted(lex.items()) if v}
    body = ('// Generated by scripts/build-foreign.py: non-English words in the readings → phonemes for the voice.\n'
            f'export const FOREIGN_LEXICON = {json.dumps(lex, ensure_ascii=False)};\n')
    OUT.write_text(body)
    print(len(lex), 'entries,', len(body.encode()), 'bytes')


if __name__ == '__main__':
    main()
