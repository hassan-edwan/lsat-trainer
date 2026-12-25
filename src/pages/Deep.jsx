import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../store.jsx';
import { navigate } from '../lib/nav.js';
import { deepReadings, startDeepQuestions } from '../lib/deep.js';
import { buildMap, statusOf, readNext } from '../lib/deepMap.js';
import { TRACKS, NODES, LINKS as HAND_LINKS, GROUPS } from '../data/deepMap.js';
import { SEMANTIC_LINKS } from '../data/semanticLinks.js';
import { CrossLinks } from '../components/CrossLinks.jsx';
const LINKS = [...HAND_LINKS, ...SEMANTIC_LINKS];
import { INTERESTS } from '../lib/taxonomy.js';
import { PageHeader } from '../components/Layout.jsx';
import ReadingGraph from '../components/ReadingGraph.jsx';
import FieldTree from '../components/FieldTree.jsx';
import { ScrollText, FlaskConical, Palette, Map as MapIcon, Hourglass, Radar, X, Flame, BookOpen, Clock, ChevronRight, Sparkles, Lightbulb, Landmark, MessagesSquare, Sprout, BookMarked, Compass, Globe, Mountain, Flower2, Scale, Languages, Brain, Amphora, Feather, Flag, Coins, Library } from 'lucide-react';

const FIELD_ICON = { arabideas: Lightbulb, states: Landmark, debates: MessagesSquare, palestine: Sprout, tradition: BookMarked, modern: Compass, colonial: Globe, southasia: Mountain, iran: Flower2, law: Scale, lang: Languages, reason: Brain, civs: Amphora, poetry: Feather, liberation: Flag, empire: Coins, theory: Library, scripture: ScrollText, science: FlaskConical, arts: Palette, muslimworld: MapIcon, history: Hourglass, now: Radar };
import { ReaderBar, SectionPill, TypeSheet, ContentsSheet, Ring as BigRing, useTypePrefs, useReadingClock, useReaderScroll, readingPositions, savePosition, readingTime, readingStreak, dayKey } from '../components/DeepReaderKit.jsx';
import { parseDeepText } from '../lib/deepText.js';
import { WithArabic, VerseBlock, WordsBlock } from '../components/ArabicText.jsx';
import ListenPlayer from '../components/ListenPlayer.jsx';
import { unlockAudio, prewarm, loadPrefs } from '../lib/narrator.js';
import { buildSegments, expandNames } from '../lib/speech.js';

const TRACK_KEY = 'deep-track';
const loadTrack = () => { try { return localStorage.getItem(TRACK_KEY); } catch { return null; } };
const keepTrack = (v) => { try { localStorage.setItem(TRACK_KEY, v); } catch { /* private mode */ } };
const splitTitle = (title = '') => { const m = title.match(/^(.+?)(: |\? )(.+)$/); return m ? [m[2] === '? ' ? `${m[1]}?` : m[1], m[3]] : [title, '']; };
const href = (id) => `#/deep/${encodeURIComponent(id)}`;
const isHub = (id) => /^deep-(sa-)?hub-/.test(id) && id !== 'deep-hub-islam';

/**
 * Deep reading: long essays built from one thesis or book each, arranged as a map. Each track starts broad and
 * links onward; every link says why the next reading follows. What you've read is remembered, so the map shows
 * where you are and what comes next. Untimed, and none of it counts toward the score.
 */
export default function Deep({ id }) {
  const { tests, deepQuestions = [], sessions, saveSession, prefs, savePrefs } = useStore();
  const all = useMemo(() => deepReadings(tests, deepQuestions, sessions), [tests, deepQuestions, sessions]);
  const byId = useMemo(() => new Map(all.map((d) => [d.id, d])), [all]);
  const map = useMemo(() => buildMap({ tracks: TRACKS, nodes: NODES, links: LINKS }, all.map((d) => d.id)), [all]);
  const titles = useMemo(() => {
    const m = new Map();
    for (const t of tests) for (const s of t.sections) for (const p of s.passages || []) if (p.title) m.set(p.id, p.title);
    return m;
  }, [tests]);

  // A reading counts as read once you reach its end, or once you've finished its questions.
  const marked = prefs.deepRead || {};
  const read = useMemo(() => new Set(all.filter((d) => marked[d.id] || (d.done && marked[d.id] !== false)).map((d) => d.id)), [marked, all]);
  const markedRef = useRef(marked);
  markedRef.current = marked;
  const setRead = (rid, on) => {
    const next = { ...markedRef.current };
    next[rid] = on ? (next[rid] || new Date().toISOString()) : false;
    savePrefs({ deepRead: next });
  };
  const start = async (d) => navigate(`/session/${await startDeepQuestions(d, saveSession)}`);

  if (id) {
    const d = byId.get(decodeURIComponent(id));
    return d ? (
      <Reader d={d} map={map} byId={byId} read={read} setRead={setRead} original={titles.get(d.passage.followsUp)} start={start} />
    ) : (
      <div className="stack">
        <PageHeader title="Deep reading" />
        <section className="card"><p className="muted">That reading isn't loaded. <a href="#/deep">Back to the map</a></p></section>
      </div>
    );
  }

  return <MapPage all={all} map={map} byId={byId} read={read} setRead={setRead} />;
}

function MapPage({ all, map, byId, read, setRead }) {
  const next = useMemo(() => readNext(map, read, 8), [map, read]);
  const count = map.ids.filter((x) => read.has(x)).length;
  const first = next[0] ? map.trackOf(next[0].id) : map.tracks[0]?.id;
  const [tid, setTid] = useState(() => { const v = loadTrack(); return map.tracks.some((t) => t.id === v) ? v : first; });
  const board = useRef(null);
  useEffect(() => { window.scrollTo(0, 0); }, []);
  const pickTrack = (v) => { setTid(v); keepTrack(v); setTimeout(() => board.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30); };
  // Read saved places after mount: the reader you just left saves its place as it unmounts, after this renders.
  const [tick, setTick] = useState(0);
  useEffect(() => { setTick(1); }, []);
  const pos = useMemo(() => readingPositions(), [tick]); // eslint-disable-line react-hooks/exhaustive-deps
  const time = useMemo(() => readingTime(), []);
  const streak = readingStreak(time);
  const todayMin = Math.round((time[dayKey()] || 0) / 60);
  const reading = Object.entries(pos).filter(([x]) => byId.has(x) && !read.has(x)).sort((a, b) => b[1].at.localeCompare(a[1].at)).slice(0, 6);
  // Today's picks: unread readings you can start now, one per field, in an order that changes each day.
  const picks = useMemo(() => {
    const seed = [...dayKey()].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
    const shown = new Set(next.map((x) => x.id));
    const rnd = (id) => [...id].reduce((h, c) => (h * 33 + c.charCodeAt(0)) >>> 0, seed) % 10007;
    const pool = map.ids.filter((x) => !read.has(x) && !shown.has(x) && !isHub(x) && statusOf(map, x, read) !== 'read').sort((a, b) => rnd(a) - rnd(b));
    const seen = new Set(); const out = [];
    for (const x of pool) { const tr = map.trackOf(x); if (seen.has(tr)) continue; seen.add(tr); out.push(byId.get(x)); if (out.length >= 8) break; }
    return out.filter(Boolean);
  }, [map, read, next, byId]);

  if (!all.length) {
    return (
      <div className="stack">
        <PageHeader title="Deep reading" />
        <section className="card"><p className="muted">No deep readings are loaded yet. Load the practice tests from the Tests tab.</p></section>
      </div>
    );
  }

  return (
    <div className="dx">
      <header className="dx-head">
        <h1>Deep reading</h1>
        <div className="dx-stats">
          <span className={`dx-stat ${streak ? 'lit' : ''}`}><Flame size={15} /> {streak ? `${streak}-day streak` : 'Read today to start a streak'}</span>
          {todayMin > 0 && <span className="dx-stat"><Clock size={15} /> {todayMin} min today</span>}
          <span className="dx-stat"><BookOpen size={15} /> {count}/{map.ids.length}</span>
        </div>
      </header>

      <FieldTree map={map} groups={GROUPS} read={read} tid={tid} icons={FIELD_ICON} onPick={pickTrack}
        isFresh={(t) => t.ids.some((x) => !read.has(x) && statusOf(map, x, read) === 'next')} />

      {reading.length > 0 && (
        <section className="dx-shelf">
          <h2>Continue reading</h2>
          <div className="dx-rail">
            {reading.map(([x, v]) => {
              const d = byId.get(x); const t = trackOf(map, x);
              return (
                <a key={x} className="dx-cont" href={href(x)} style={{ '--track': t.color }}>
                  <div className="dx-cont-track">{t.title.split(':')[0]}</div>
                  <h3>{splitTitle(d.passage.title)[0]}</h3>
                  <div className="dx-cont-bar"><span style={{ width: `${v.f * 100}%` }} /></div>
                  <div className="dx-cont-meta">{Math.max(1, Math.round(d.minutes * (1 - v.f)))} min left</div>
                </a>
              );
            })}
          </div>
        </section>
      )}

      {next.length > 0 && (
        <section className="dx-shelf">
          <h2>{read.size ? 'Up next for you' : 'Start here'}</h2>
          <div className="dx-rail">
            {next.map((x) => <NextCard key={x.id} x={x} d={byId.get(x.id)} map={map} byId={byId} />)}
          </div>
        </section>
      )}

      {picks.length > 0 && (
        <section className="dx-shelf">
          <h2><Sparkles size={16} /> Today's picks</h2>
          <div className="dx-rail">
            {picks.map((d) => {
              const t = trackOf(map, d.id); const [m, sub] = splitTitle(d.passage.title);
              return (
                <a key={d.id} className="dx-small" href={href(d.id)} style={{ '--track': t.color }}>
                  <div className="dx-small-track">{t.title.split(':')[0]}</div>
                  <h3>{m}</h3>
                  {sub && <p>{sub}</p>}
                  <div className="dx-small-meta">{d.minutes} min</div>
                </a>
              );
            })}
          </div>
        </section>
      )}

      <nav className="dx-tools" aria-label="More ways in">
        <a href="#/words">Word bank <ChevronRight size={16} /></a>
      </nav>

      <div ref={board} className="dx-board-anchor" />
      <SkillTree map={map} byId={byId} read={read} setRead={setRead} tid={tid} />
    </div>
  );
}

function trackOf(map, id) { return map.tracks.find((t) => t.id === map.trackOf(id)) || { title: '', color: '#888' }; }

function NextCard({ x, d, map, byId }) {
  const t = trackOf(map, x.id);
  const [main, sub] = splitTitle(d.passage.title);
  return (
    <a className="dx-card" href={href(x.id)} style={{ '--track': t.color }}>
      <div className="dx-card-top">
        <span className="dx-card-track">{t.title.split(':')[0]}</span>
        <span className="dx-card-min">{d.minutes} min</span>
      </div>
      <h3>{main}</h3>
      {sub && <p className="dx-card-sub">{sub}</p>}
      <p className="dx-card-why">
        {x.via ? <>Because you read <i>{splitTitle(byId.get(x.via.from)?.passage.title || '')[0]}</i></> : isHub(x.id) ? 'The overview of this field' : 'A starting point'}
      </p>
    </a>
  );
}

function SkillTree({ map, byId, read, setRead, tid }) {
  const [open, setOpen] = useState(null);
  const track = map.tracks.find((t) => t.id === tid) || map.tracks[0];
  const label = (x) => (NODES[x] && NODES[x][2]) || splitTitle(byId.get(x)?.passage.title || '')[0];

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setOpen(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <section className="st">
      <div className="st-board" style={{ '--track': track.color }}>
        <div className="st-board-head">
          <h2 className="st-board-title">{track.title}</h2>
          <p className="st-blurb">{track.blurb}</p>
        </div>
        <ReadingGraph
          key={track.id}
          map={map}
          track={track}
          read={read}
          statusOf={(x) => statusOf(map, x, read)}
          label={label}
          foreignColor={(x) => trackOf(map, x).color}
          selected={open}
          onSelect={(x) => setOpen((o) => (o === x ? null : x))}
        />
        <div className="st-legend small-text muted">
          <span><i className="lg lg-theme" /> Theme</span>
          <span><i className="lg lg-thinker" /> Thinker or country</span>
          <span><i className="lg lg-arg" /> Work or argument</span>
          <span><i className="lg lg-read" /> Read</span>
          <span><i className="lg lg-next" /> Ready</span>
          <span><i className="lg lg-foreign" /> Links to another field</span>
          <span className="st-hint">Tap a reading to light up its paths · drag and pinch to explore</span>
        </div>
      </div>

      {open && <Preview id={open} map={map} byId={byId} read={read} setRead={setRead} onClose={() => setOpen(null)} />}
    </section>
  );
}

function Preview({ id, map, byId, read, setRead, onClose }) {
  const d = byId.get(id);
  const t = trackOf(map, id);
  const st = statusOf(map, id, read);
  const [main, sub] = splitTitle(d.passage.title);
  const ins = map.parents.get(id);
  const outs = map.children.get(id);
  const via = ins.find((e) => read.has(e.from)) || ins[0];
  const missing = ins.filter((e) => !read.has(e.from));
  return (
    <div className="st-sheet-back" onClick={onClose}>
      <div className="st-sheet" role="dialog" aria-modal="true" aria-label={d.passage.title} style={{ '--track': t.color }} onClick={(e) => e.stopPropagation()}>
        <button className="ghost st-close" onClick={onClose} aria-label="Close"><X size={18} /></button>
        <div className="small-text dm-track-label">{t.title}{isHub(id) ? ' · overview' : ''}</div>
        <h2 className="st-sheet-title">{main}</h2>
        {sub && <p className="st-sheet-sub">{sub}</p>}
        <div className="st-meta small-text">
          <span className={`st-pill ${st}`}>{st === 'read' ? 'Read' : st === 'next' ? 'Ready to read' : 'Later on the path'}</span>
          <span className="muted">{d.minutes} min · {d.questions.length} questions</span>
        </div>
        <p className="st-why">{via ? via.why : t.blurb}</p>
        {st === 'later' && missing.length > 0 && (
          <p className="small-text muted">Best after {missing.map((e, i) => <span key={e.from}>{i > 0 && ' or '}<i>{splitTitle(byId.get(e.from).passage.title)[0]}</i></span>)}, though you can read it now.</p>
        )}
        {ins.length > 0 && (
          <div className="st-rel small-text"><span className="muted">Builds on</span> {ins.map((e) => <a key={e.from} href={href(e.from)} className="st-chip" style={{ '--c': trackOf(map, e.from).color }}>{read.has(e.from) ? '✓ ' : ''}{splitTitle(byId.get(e.from).passage.title)[0]}</a>)}</div>
        )}
        {outs.length > 0 && (
          <div className="st-rel small-text"><span className="muted">Opens</span> {outs.map((e) => <a key={e.to} href={href(e.to)} className="st-chip" style={{ '--c': trackOf(map, e.to).color }}>{splitTitle(byId.get(e.to).passage.title)[0]}</a>)}</div>
        )}
        {(map.related?.get(id) || []).length > 0 && (
          <div className="st-rel small-text"><span className="muted">Related</span> {map.related.get(id).map((r) => <a key={r.other} href={href(r.other)} className="st-chip" style={{ '--c': trackOf(map, r.other).color }}>{splitTitle(byId.get(r.other).passage.title)[0]}</a>)}</div>
        )}
        <div className="st-actions">
          <a className="button primary" href={href(id)}>{st === 'read' ? 'Read again' : 'Read'}</a>
          <button className="ghost small" onClick={() => setRead(id, st !== 'read')}>{st === 'read' ? 'Mark unread' : 'Mark as read'}</button>
        </div>
      </div>
    </div>
  );
}


function Links({ title, items, byId, map, read, dir }) {
  if (!items.length) return null;
  return (
    <section className="dm-links">
      <h2>{title}</h2>
      <ul>
        {items.map((e) => {
          const other = dir === 'rel' ? e.other : dir === 'out' ? e.to : e.from;
          const t = trackOf(map, other);
          return (
            <li key={other} style={{ '--track': t.color }}>
              <a href={href(other)} className="dm-link-title">
                <i className={`dm-dot ${statusOf(map, other, read)}`} /> {byId.get(other)?.passage.title}
              </a>
              <span className="small-text muted"> · {t.title}</span>
              <p className="small-text">{e.why}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** What to read after this one: an unread reading it opens, then an unread related one, then the general next. */
function upNext(map, id, read) {
  const outs = (map.children.get(id) || []).map((e) => e.to).filter((x) => !read.has(x) && x !== id);
  if (outs.length) return { id: outs[0], why: map.children.get(id).find((e) => e.to === outs[0]).why };
  const rel = (map.related?.get(id) || []).filter((r) => !read.has(r.other));
  if (rel.length) return { id: rel[0].other, why: rel[0].why };
  const n = readNext(map, new Set([...read, id]), 1)[0];
  return n ? { id: n.id, why: n.via?.why || '' } : null;
}

function Reader({ d, map, byId, read, setRead, original, start }) {
  const p = d.passage;
  const article = useRef(null);
  const end = useRef(null);
  const isRead = read.has(d.id);
  const [type, setType] = useTypePrefs();
  const [sheet, setSheet] = useState(null);
  const [finished, setFinished] = useState(false);
  const [resumed, setResumed] = useState(null);
  const [listen, setListen] = useState(false);
  const body = useRef(null);
  const cover = useRef(null);
  const listenApi = useRef(null);
  useReadingClock();
  useEffect(() => { setListen(false); }, [d.id]);
  useEffect(() => {
    document.body.classList.toggle('listening', listen);
    return () => document.body.classList.remove('listening');
  }, [listen]);

  const blocks = useMemo(() => parseDeepText(p.text), [p.text]);
  const heads = useMemo(() => blocks.map((b, i) => ({ id: `sec-${i}`, text: b.text, type: b.type })).filter((h) => h.type === 'h2'), [blocks]);
  const headIds = useMemo(() => heads.map((h) => h.id), [heads]);
  const [sc, toggleBar] = useReaderScroll(article, headIds);
  const minutesLeft = Math.round(d.minutes * (1 - sc.progress));

  // Full-screen reading: hide the app's own bars while a reading is open, and tint the page to the chosen paper.
  useEffect(() => {
    document.body.classList.add('reading-mode');
    return () => { document.body.classList.remove('reading-mode'); delete document.body.dataset.readerTheme; };
  }, []);
  useEffect(() => { document.body.dataset.readerTheme = type.theme; }, [type.theme]);

  // Pick up where you left off.
  useEffect(() => {
    const saved = readingPositions()[d.id];
    window.scrollTo(0, 0);
    setFinished(false);
    // Arriving from search: open at the section that matched.
    let jump = null;
    try { jump = JSON.parse(sessionStorage.getItem('deep-jump') || 'null'); } catch { /* ignore */ }
    if (jump && jump.href === `#/deep/${encodeURIComponent(d.id)}`) {
      sessionStorage.removeItem('deep-jump');
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const el = document.getElementById(jump.sec);
        if (el) { el.scrollIntoView({ block: 'start', behavior: 'instant' }); window.scrollBy(0, -70); el.classList.add('rd-flash'); setTimeout(() => el.classList.remove('rd-flash'), 2200); }
      }));
      return;
    }
    if (saved && article.current) {
      const go = () => {
        const r = article.current.getBoundingClientRect();
        const total = r.height - window.innerHeight * 0.6;
        window.scrollTo({ top: window.scrollY + r.top + saved.f * total, behavior: 'instant' });
        setResumed(Math.round(saved.f * 100));
        setTimeout(() => setResumed(null), 3500);
      };
      requestAnimationFrame(() => requestAnimationFrame(go));
    }
  }, [d.id]);
  // Get the voice ready while the reader settles in: if it has been downloaded before, load it in the background
  // and make the first few pieces from the paragraph on screen, so pressing Listen starts at once.
  useEffect(() => {
    const t = setTimeout(() => {
      if (!body.current) return;
      const base = buildSegments(blocks, p.title);
      const pr = loadPrefs();
      const segs = pr.names === true && !String(pr.voice).startsWith('nabra:') ? expandNames(base) : base;
      const kids = body.current.children;
      let k = 0;
      for (; k < segs.length; k += 1) {
        const el = segs[k].b < 0 ? null : kids[segs[k].b];
        if (el && el.getBoundingClientRect().bottom > 94) break;
      }
      if (k >= segs.length) k = 0;
      prewarm(segs.slice(k, k + 6).filter((x) => x.lang === 'en'));
    }, 2500);
    return () => clearTimeout(t);
  }, [d.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Remember the place every few seconds and on leaving.
  const progRef = useRef(0);
  progRef.current = sc.progress;
  useEffect(() => {
    const save = () => savePosition(d.id, progRef.current);
    const iv = setInterval(save, 4000);
    const vis = () => { if (document.visibilityState === 'hidden') save(); };
    document.addEventListener('visibilitychange', vis);
    return () => { clearInterval(iv); document.removeEventListener('visibilitychange', vis); save(); };
  }, [d.id]);

  // Reaching the end of the text counts as having read it, and opens the finish card.
  useEffect(() => {
    if (isRead) return undefined;
    let done = false;
    const check = () => {
      if (done || !end.current) return;
      if (end.current.getBoundingClientRect().top < window.innerHeight * 0.9) {
        done = true;
        setRead(d.id, true);
        savePosition(d.id, 1);
        setFinished(true);
        try { navigator.vibrate?.(12); } catch { /* not supported */ }
      }
    };
    window.addEventListener('scroll', check, { passive: true });
    return () => window.removeEventListener('scroll', check);
  }, [d.id, isRead]); // eslint-disable-line react-hooks/exhaustive-deps

  const t = trackOf(map, d.id);
  const ins = map.parents.get(d.id) || [];
  const outs = map.children.get(d.id) || [];
  const nx = upNext(map, d.id, read);
  const nd = nx && byId.get(nx.id);
  const trackDone = t.ids ? t.ids.filter((x) => read.has(x) || x === d.id).length : 0;
  const [main, sub] = splitTitle(p.title);
  const goto = (hid) => {
    const el = document.getElementById(hid);
    if (el) window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top - 70, behavior: 'smooth' });
  };
  const onTextTap = (e) => {
    if (window.getSelection()?.toString()) return;
    if (e.target.closest('a,button')) return;
    // While listening, tapping a paragraph reads from there.
    if (listen && listenApi.current && body.current) {
      const el = [...body.current.children].find((c) => c.contains(e.target));
      if (el && listenApi.current.playBlock([...body.current.children].indexOf(el))) return;
    }
    toggleBar();
  };

  return (
    <article ref={article} className={`deep-reader rd rt-${type.theme} rs-${type.size}`} style={{ '--track': t.color }}>
      <ReaderBar title={main} color={t.color} progress={sc.progress} hidden={sc.hidden} pastTitle={sc.pastTitle}
        onType={() => setSheet('type')} onContents={heads.length > 1 ? () => setSheet('toc') : null}
        onListen={() => { unlockAudio(); setListen((v) => !v); }} listening={listen} />
      {resumed != null && <div className="rd-toast" role="status">Picked up at {resumed}% · <button onClick={() => { window.scrollTo({ top: 0, behavior: 'smooth' }); setResumed(null); }}>Start over</button></div>}

      <header className="rd-cover" ref={cover}>
        <div className="rd-cover-track">{t.title}{isHub(d.id) ? ' · overview' : ins.length ? '' : ' · a starting point'}</div>
        <h1>{main}</h1>
        {sub && <p className="rd-cover-sub">{sub}</p>}
        <div className="rd-cover-meta">
          <span>{d.minutes} min</span>
          {heads.length > 0 && <span>{heads.length} sections</span>}
          {d.questions.length > 0 && <span>{d.questions.length} questions</span>}
          {isRead && <span className="rd-done-tag">✓ Read</span>}
        </div>
        {original && <div className="rd-cover-note">Goes deeper on the Reading passage “{original}”</div>}
        {ins.length > 0 && (
          <div className="rd-cover-note">
            Builds on {ins.map((e, i) => (
              <span key={e.from}>{i > 0 && (i === ins.length - 1 ? ' and ' : ', ')}<a href={href(e.from)}>{splitTitle(byId.get(e.from)?.passage.title || '')[0]}</a></span>
            ))}
          </div>
        )}
      </header>

      <div className="deep-body" ref={body} onClick={onTextTap}>
        {blocks.map((b, i) => {
          if (b.type === 'h2') return <h2 key={i} id={`sec-${i}`} className="deep-h2">{b.text}</h2>;
          if (b.type === 'verse') return <VerseBlock key={i} lines={b.lines} lang={b.lang} />;
          if (b.type === 'words') return <WordsBlock key={i} words={b.words} lang={b.lang} />;
          return <p key={i} className={b.lines ? 'verse' : undefined}><WithArabic text={b.text} /></p>;
        })}
      </div>
      {!listen && <SectionPill heads={heads} section={sc.section} minutesLeft={minutesLeft} hidden={sc.hidden && sc.progress < 0.995} onOpen={() => setSheet('toc')} />}
      {listen && <ListenPlayer key={d.id} blocks={blocks} title={p.title} heads={heads} bodyRef={body} coverRef={cover} api={listenApi} onClose={() => setListen(false)} />}
      <div ref={end} aria-hidden="true" />

      <section className={`rd-end ${finished ? 'pop' : ''}`}>
        <div className="rd-end-badge"><BigRing value={t.ids ? trackDone / t.ids.length : 1} color={t.color} size={84} stroke={5}><span className="rd-end-check">✓</span></BigRing></div>
        <h2>{finished ? 'Finished' : isRead ? 'You have read this' : 'The end'}</h2>
        {t.ids && <p className="rd-end-sub">{trackDone} of {t.ids.length} in {t.title.split(':')[0]}</p>}
        <div className="rd-end-actions">
          {d.questions.length > 0 && (
            <button className="primary" onClick={() => start(d)}>
              {d.open ? 'Continue the questions' : d.done ? `Answer the ${d.questions.length} questions again` : `Test yourself · ${d.questions.length} questions`}
            </button>
          )}
          {d.done && <a className="button" href={`#/session/${d.done}`}>Review your answers</a>}
        </div>
        {nd && (
          <a className="rd-next" href={href(nx.id)} style={{ '--track': trackOf(map, nx.id).color }}>
            <span className="rd-next-label">Up next · {nd.minutes} min</span>
            <span className="rd-next-title">{splitTitle(nd.passage.title)[0]}</span>
            {nx.why && <span className="rd-next-why">{nx.why}</span>}
            <span className="rd-next-go">Start reading <ChevronRight size={16} /></span>
          </a>
        )}
        <button className="ghost small rd-mark" onClick={() => setRead(d.id, !isRead)}>{isRead ? 'Mark as unread' : 'Mark as read'}</button>
      </section>

      <Links title="Where this leads" items={outs} byId={byId} map={map} read={read} dir="out" />
      <Links title="Builds on" items={ins} byId={byId} map={map} read={read} dir="in" />
      <Links title="Related readings" items={map.related?.get(d.id) || []} byId={byId} map={map} read={read} dir="rel" />
      <CrossLinks id={d.id} />
      {!!p.sources?.length && (
        <footer className="deep-sources">
          <h2>Sources</h2>
          <ol>
            {p.sources.map((s, i) => (
              <li key={i}><span className="deep-src-author">{s.author}</span>, <i>{s.title}</i>{s.year ? ` (${s.year})` : ''}</li>
            ))}
          </ol>
        </footer>
      )}

      {sheet === 'type' && <TypeSheet type={type} setType={setType} onClose={() => setSheet(null)} />}
      {sheet === 'toc' && <ContentsSheet heads={heads} section={sc.section} minutesLeft={minutesLeft} onPick={goto} onClose={() => setSheet(null)} />}
    </article>
  );
}

/** For the Today page: the reading you left halfway, or else the next one on your path. */
export function ContinueReading() {
  const { tests, deepQuestions = [], sessions, prefs } = useStore();
  const all = useMemo(() => deepReadings(tests, deepQuestions, sessions), [tests, deepQuestions, sessions]);
  const [tick, setTick] = useState(0);
  useEffect(() => { setTick(1); }, []);
  const pick = useMemo(() => {
    if (!all.length) return null;
    const byId = new Map(all.map((d) => [d.id, d]));
    const map = buildMap({ tracks: TRACKS, nodes: NODES, links: LINKS }, all.map((d) => d.id));
    const marked = prefs.deepRead || {};
    const read = new Set(all.filter((d) => marked[d.id] || (d.done && marked[d.id] !== false)).map((d) => d.id));
    const open = Object.entries(readingPositions()).filter(([x]) => byId.has(x) && !read.has(x)).sort((a, b) => b[1].at.localeCompare(a[1].at))[0];
    if (open) return { d: byId.get(open[0]), f: open[1].f, t: trackOf(map, open[0]) };
    const n = readNext(map, read, 1)[0];
    return n ? { d: byId.get(n.id), f: 0, t: trackOf(map, n.id) } : null;
  }, [all, prefs.deepRead, tick]);
  if (!pick) return null;
  const [main, sub] = splitTitle(pick.d.passage.title);
  return (
    <a className="today-read" href={href(pick.d.id)} style={{ '--track': pick.t.color }}>
      <div className="today-read-label">{pick.f ? 'Continue reading' : 'Your next deep reading'} · {pick.t.title.split(':')[0]}</div>
      <div className="today-read-title">{main}</div>
      {sub && <div className="today-read-sub">{sub}</div>}
      {pick.f > 0 && <div className="dx-cont-bar"><span style={{ width: `${pick.f * 100}%` }} /></div>}
      <div className="today-read-meta">{pick.f ? `${Math.max(1, Math.round(pick.d.minutes * (1 - pick.f)))} min left` : `${pick.d.minutes} min`} <ChevronRight size={16} /></div>
    </a>
  );
}
