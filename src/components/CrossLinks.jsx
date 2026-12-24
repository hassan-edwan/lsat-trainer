import { useEffect, useState } from 'react';
import { dirOf } from './ArabicText.jsx';

/** The network across sections, found by meaning (public/search/links.json): loaded once, shared. */
let cache = null, pending = null;
export function useCrossLinks() {
  const [d, setD] = useState(cache);
  useEffect(() => {
    if (cache) return;
    pending ||= fetch(`${import.meta.env.BASE_URL}search/links.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    pending.then((x) => { if (x) { cache = x; setD(x); } });
  }, []);
  return d;
}

/** At the foot of a reading: words from other readings and practice passages on the same ground. */
export function CrossLinks({ id }) {
  const d = useCrossLinks();
  const r = d?.r?.[id];
  if (!r || (!r.w.length && !r.p.length)) return null;
  return (
    <section className="xl">
      <h2>Across the site</h2>
      {r.w.length > 0 && (
        <>
          <h3>Words close to this reading</h3>
          <div className="xl-words">
            {r.w.map(([key, ar, tr, gloss, lang]) => (
              <a key={key} className="xl-word" href={`#/words/${encodeURIComponent(key)}`}>
                <span lang={lang} dir={dirOf(lang)}>{ar}</span>
                <small>{tr ? `${tr} · ` : ''}{gloss}</small>
              </a>
            ))}
          </div>
        </>
      )}
      {r.p.length > 0 && (
        <>
          <h3>Practise on the same ground</h3>
          <ul className="xl-list">{r.p.map((t) => <li key={t}><a href={`#/reading/${encodeURIComponent(t)}`}>{t}</a></li>)}</ul>
        </>
      )}
    </section>
  );
}
