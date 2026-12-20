import { arabicRuns } from '../lib/deepText.js';

// Renders text with any Arabic runs isolated, right-to-left, in the Arabic face.
export function WithArabic({ text }) {
  return arabicRuns(text).map((r, i) => (r.ar
    ? <bdi key={i} lang="ar" dir="rtl" className="ar">{r.text}</bdi>
    : <span key={i}>{r.text}</span>));
}

// A couplet or several: each line shows its two half-lines right-to-left, then
// the transliteration and the translation beneath.
export function VerseBlock({ lines }) {
  return (
    <figure className="ar-verse">
      {lines.map((l, i) => (
        <div className="ar-line" key={i}>
          <div className="ar-bayt" lang="ar" dir="rtl">
            {l.ar.map((h, j) => <span className="ar-hemi" key={j}>{h}</span>)}
          </div>
          {l.tr && <div className="ar-tr">{l.tr}</div>}
          {l.en && <div className="ar-en"><WithArabic text={l.en} /></div>}
          {l.note && <div className="ar-note"><WithArabic text={l.note} /></div>}
        </div>
      ))}
    </figure>
  );
}

// A small word study: the word, how it sounds, its root letters and meaning.
export function WordsBlock({ words }) {
  return (
    <div className="ar-words" role="list">
      {words.map((w, i) => (
        <div className="ar-word" role="listitem" key={i}>
          <div className="ar-word-head">
            <span className="ar-word-ar" lang="ar" dir="rtl">{w.ar}</span>
            {w.tr && <span className="ar-word-tr">{w.tr}</span>}
            {w.root && <span className="ar-word-root" title="Root letters"><span className="ar-root-label">root</span> <bdi lang="ar" dir="rtl">{w.root}</bdi></span>}
          </div>
          {w.meaning && <div className="ar-word-meaning"><WithArabic text={w.meaning} /></div>}
          {w.note && <div className="ar-word-note"><WithArabic text={w.note} /></div>}
        </div>
      ))}
    </div>
  );
}
