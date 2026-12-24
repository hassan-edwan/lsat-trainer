import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, List, Type, X, Check, Headphones } from 'lucide-react';

/*
 * The pieces of the immersive reader: where you left off, how long you've read, the text settings, the bar that
 * slides away while you read, the section pill and the sheets that open from it. Positions and reading time live in
 * localStorage (they change every few seconds, so they stay out of the database).
 */

const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
export const dayKey = (d = new Date()) => d.toLocaleDateString('en-CA');

export function readingPositions() { return get('deep-pos', {}); }
export function savePosition(id, f) {
  const all = get('deep-pos', {});
  if (f < 0.03 || f > 0.97) delete all[id];
  else all[id] = { f: Math.round(f * 1000) / 1000, at: new Date().toISOString() };
  put('deep-pos', all);
}
export function readingTime() { return get('deep-time', {}); }
function addTime(sec) {
  const t = get('deep-time', {});
  const k = dayKey();
  t[k] = (t[k] || 0) + sec;
  put('deep-time', t);
}
/** Days in a row with at least a minute of reading, ending today (or yesterday, if today hasn't started yet). */
export function readingStreak(time = readingTime()) {
  const d = new Date();
  if (!((time[dayKey(d)] || 0) >= 60)) d.setDate(d.getDate() - 1);
  let n = 0;
  while ((time[dayKey(d)] || 0) >= 60) { n += 1; d.setDate(d.getDate() - 1); }
  return n;
}

const SIZES = ['S', 'M', 'L', 'XL'];
const THEMES = [
  { id: 'paper', label: 'Paper' },
  { id: 'sepia', label: 'Sepia' },
  { id: 'night', label: 'Night' },
];
export function useTypePrefs() {
  const [t, setT] = useState(() => ({ size: 1, theme: 'paper', ...get('deep-type', {}) }));
  const set = (patch) => setT((old) => { const v = { ...old, ...patch }; put('deep-type', v); return v; });
  return [t, set];
}

/** Counts reading time while the page is visible and you've touched or scrolled it in the last minute. */
export function useReadingClock() {
  useEffect(() => {
    let last = Date.now();
    const poke = () => { last = Date.now(); };
    const evs = ['scroll', 'touchstart', 'keydown', 'pointerdown'];
    evs.forEach((e) => window.addEventListener(e, poke, { passive: true }));
    const iv = setInterval(() => {
      if (document.visibilityState === 'visible' && Date.now() - last < 60000) addTime(10);
    }, 10000);
    return () => { clearInterval(iv); evs.forEach((e) => window.removeEventListener(e, poke)); };
  }, []);
}

/**
 * Tracks the reader as you scroll: how far through you are, which section you're in, and whether the top bar
 * should hide (scrolling down) or come back (scrolling up, or near the top).
 */
export function useReaderScroll(articleRef, headIds) {
  const [s, setS] = useState({ progress: 0, hidden: false, section: -1, pastTitle: false });
  useEffect(() => {
    let lastY = window.scrollY, raf = 0;
    const measure = () => {
      raf = 0;
      const el = articleRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const y = window.scrollY;
      const total = Math.max(1, r.height - window.innerHeight * 0.6);
      const progress = Math.min(1, Math.max(0, -r.top / total));
      let section = -1;
      for (let i = 0; i < headIds.length; i += 1) {
        const h = document.getElementById(headIds[i]);
        if (h && h.getBoundingClientRect().top < window.innerHeight * 0.35) section = i;
      }
      const dy = y - lastY;
      lastY = y;
      setS((old) => {
        let hidden = old.hidden;
        if (y < 80) hidden = false;
        else if (dy > 6) hidden = true;
        else if (dy < -6) hidden = false;
        const pastTitle = -r.top > 220;
        if (hidden === old.hidden && section === old.section && pastTitle === old.pastTitle && Math.abs(progress - old.progress) < 0.002) return old;
        return { progress, hidden, section, pastTitle };
      });
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(measure); };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(raf); };
  }, [articleRef, headIds.join('|')]); // eslint-disable-line react-hooks/exhaustive-deps
  const show = useCallback(() => setS((o) => ({ ...o, hidden: !o.hidden })), []);
  return [s, show];
}

/** The slim bar across the top of the reader. The title fades in once the big one has scrolled away. */
export function ReaderBar({ title, color, progress, hidden, pastTitle, onType, onContents, onListen, listening }) {
  return (
    <div className={`rd-bar ${hidden ? 'hide' : ''}`} style={{ '--track': color }}>
      <a className="rd-icon" href="#/deep" aria-label="Back to the reading map"><ChevronLeft size={24} /></a>
      <div className={`rd-bar-title ${pastTitle ? 'on' : ''}`}>{title}</div>
      {onListen && <button className={`rd-icon ${listening ? 'on' : ''}`} onClick={onListen} aria-label="Listen" aria-pressed={!!listening}><Headphones size={20} /></button>}
      {onContents && <button className="rd-icon" onClick={onContents} aria-label="Contents"><List size={20} /></button>}
      <button className="rd-icon" onClick={onType} aria-label="Text settings"><Type size={20} /></button>
      <div className="rd-progress" aria-hidden="true"><span style={{ transform: `scaleX(${progress})` }} /></div>
    </div>
  );
}

/** A bottom sheet that slides up, with a grab handle; tap outside or swipe it down to close. */
export function Sheet({ title, onClose, children }) {
  const ref = useRef(null);
  const drag = useRef(null);
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    document.body.classList.add('sheet-open');
    return () => { window.removeEventListener('keydown', onKey); document.body.classList.remove('sheet-open'); };
  }, [onClose]);
  const start = (e) => { drag.current = { y: e.touches[0].clientY, dy: 0 }; };
  const move = (e) => {
    if (!drag.current) return;
    const dy = Math.max(0, e.touches[0].clientY - drag.current.y);
    drag.current.dy = dy;
    if (ref.current) ref.current.style.transform = `translateY(${dy}px)`;
  };
  const end = () => {
    if (!drag.current) return;
    const { dy } = drag.current;
    drag.current = null;
    if (dy > 90) onClose();
    else if (ref.current) ref.current.style.transform = '';
  };
  return (
    <div className="rd-sheet-back" onClick={onClose}>
      <div className="rd-sheet" ref={ref} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="rd-grab" onTouchStart={start} onTouchMove={move} onTouchEnd={end}><span /></div>
        <div className="rd-sheet-head">
          <h2>{title}</h2>
          <button className="rd-icon" onClick={onClose} aria-label="Close"><X size={20} /></button>
        </div>
        <div className="rd-sheet-body">{children}</div>
      </div>
    </div>
  );
}

export function TypeSheet({ type, setType, onClose }) {
  return (
    <Sheet title="Text" onClose={onClose}>
      <div className="rd-type-row" role="group" aria-label="Text size">
        {SIZES.map((s, i) => (
          <button key={s} className={type.size === i ? 'on' : ''} onClick={() => setType({ size: i })} style={{ fontSize: `${0.85 + i * 0.18}rem` }} aria-label={`Size ${s}`}>Aa</button>
        ))}
      </div>
      <div className="rd-theme-row" role="group" aria-label="Page colour">
        {THEMES.map((t) => (
          <button key={t.id} className={`rd-swatch sw-${t.id} ${type.theme === t.id ? 'on' : ''}`} onClick={() => setType({ theme: t.id })}>
            <span className="rd-swatch-dot">{type.theme === t.id && <Check size={16} />}</span>
            {t.label}
          </button>
        ))}
      </div>
    </Sheet>
  );
}

export function ContentsSheet({ heads, section, minutesLeft, onPick, onClose }) {
  return (
    <Sheet title="In this reading" onClose={onClose}>
      <p className="rd-sheet-note">{minutesLeft > 0 ? `About ${minutesLeft} min left` : 'Nearly done'}</p>
      <ol className="rd-toc">
        {heads.map((h, i) => (
          <li key={h.id} className={i < section ? 'past' : i === section ? 'now' : ''}>
            <button onClick={() => { onPick(h.id); onClose(); }}>
              <span className="rd-toc-n">{i < section ? <Check size={14} /> : i + 1}</span>
              <span className="rd-toc-t">{h.text}</span>
            </button>
          </li>
        ))}
      </ol>
    </Sheet>
  );
}

/** The pill that floats at the bottom while you read: where you are, and how long is left. Tap for the contents. */
export function SectionPill({ heads, section, minutesLeft, onOpen, hidden }) {
  if (!heads.length) return null;
  const cur = heads[Math.max(0, section)];
  return (
    <div className={`rd-pill-wrap ${hidden ? 'hide' : ''}`}>
      <button className="rd-pill" onClick={onOpen}>
        <span className="rd-pill-n">{Math.max(1, section + 1)}/{heads.length}</span>
        <span className="rd-pill-t">{section < 0 ? 'Opening' : cur.text}</span>
        <span className="rd-pill-m">{minutesLeft > 0 ? `${minutesLeft} min left` : 'last page'}</span>
      </button>
    </div>
  );
}

/** A progress ring, used on the map's field circles and the finish screen. */
export function Ring({ value, color, size = 64, stroke = 4, children }) {
  const r = size / 2 - stroke, c = 2 * Math.PI * r;
  return (
    <span className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(127,127,127,.18)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={`${c * Math.max(0, Math.min(1, value))} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} className="ring-fg" />
      </svg>
      {children && <span className="ring-in">{children}</span>}
    </span>
  );
}
