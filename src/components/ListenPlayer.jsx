import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Play, Pause, SkipBack, SkipForward, X, LocateFixed, Download, Check, Loader2 } from 'lucide-react';
import { buildSegments, expandNames } from '../lib/speech.js';
import { Narrator, VOICES, RATES, modelMB, bestSystemVoice, nativeVoice, loadPrefs, savePrefs, isArabicVoice } from '../lib/narrator.js';

/**
 * The read-aloud player docked at the bottom of a deep reading. It reads headings and paragraphs in a natural
 * neural voice, highlights the paragraph being read and keeps it in view. `api` gets { playBlock(i) } so the reader
 * can start reading from a tapped paragraph.
 */
export default function ListenPlayer({ blocks, title, heads, bodyRef, coverRef, onClose, api }) {
  const base = useMemo(() => buildSegments(blocks, title), [blocks, title]);
  // Arabic names said by the device's Arabic voice (every letter right), the rest by the chosen voice.
  const [names, setNames] = useState(() => loadPrefs().names === true);
  const [n] = useState(() => new Narrator(base, { title }));
  const s = useSyncExternalStore((fn) => n.subscribe(fn), () => n.s);
  // The Arabic-speaking voice says the names itself; only the others hand them to the device's Arabic voice.
  const split = names && s.engine !== 'system' ? !isArabicVoice(s.voice) : names;
  const segs = useMemo(() => (split ? expandNames(base) : base), [base, split]);
  useEffect(() => { n.setSegs(segs); }, [n, segs]);
  useEffect(() => () => n.destroy(), [n]);
  const [menu, setMenu] = useState(false);
  const seg = segs[s.i] || segs[0];
  const elOf = (b) => (b < 0 ? coverRef.current?.querySelector('h1') : bodyRef.current?.children[b]);

  // Where to start: the first readable paragraph on screen.
  const startIndex = () => {
    const top = 70;
    for (let k = 0; k < segs.length; k += 1) {
      const el = elOf(segs[k].b);
      if (el && el.getBoundingClientRect().bottom > top + 24) return k;
    }
    return 0;
  };
  const started = useRef(false);
  const begin = () => { started.current = true; n.start(startIndex()); };
  useEffect(() => {
    // Opening the player starts reading at once when the voice is already on this device (a tap opened it).
    if (s.engine === 'system' || s.downloaded) begin();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  api.current = {
    playBlock(b) {
      const k = segs.findIndex((x) => x.b === b);
      if (k < 0) return false;
      started.current = true;
      if (s.engine === 'kokoro' && !s.downloaded && s.status === 'idle') { n.jump(k); return true; }
      n.start(k);
      return true;
    },
  };

  // Highlight the paragraph being read, and keep it in view.
  const touched = useRef(0);
  useEffect(() => {
    const poke = () => { touched.current = Date.now(); };
    window.addEventListener('touchstart', poke, { passive: true });
    window.addEventListener('wheel', poke, { passive: true });
    return () => { window.removeEventListener('touchstart', poke); window.removeEventListener('wheel', poke); };
  }, []);
  const active = s.status !== 'idle' || started.current;
  useEffect(() => {
    if (!active || !seg) return undefined;
    const el = elOf(seg.b);
    if (!el) return undefined;
    el.classList.add('rd-speaking');
    if (s.follow && Date.now() - touched.current > 4000) {
      const r = el.getBoundingClientRect();
      const playerH = document.querySelector('.ls')?.getBoundingClientRect().height || 140;
      const bottom = window.innerHeight - playerH - 24;
      // Within a long paragraph, follow the part being read.
      const frac = seg.parts > 1 ? seg.part / seg.parts : 0;
      const y = r.top + frac * r.height;
      if (y < 80 || y + Math.min(r.height * (1 / (seg.parts || 1)), 160) > bottom) {
        window.scrollTo({ top: window.scrollY + y - Math.min(140, window.innerHeight * 0.22), behavior: 'smooth' });
      }
    }
    return () => el.classList.remove('rd-speaking');
  }, [seg, active, s.follow]); // eslint-disable-line react-hooks/exhaustive-deps

  const secName = seg && seg.sec >= 0 ? heads[seg.sec]?.text : 'Opening';
  n.sectionLabel = secName;
  const playing = s.status === 'playing' || s.status === 'buffering';
  const needsConsent = s.engine === 'kokoro' && !s.downloaded && (s.status === 'idle' || s.status === 'loading' || s.status === 'error');
  const mb = (x) => Math.round(x / 1e6);
  const voice = VOICES.find((v) => v.id === s.voice) || VOICES[0];
  const sys = s.engine === 'system';

  return (
    <div className="ls" role="region" aria-label="Listen" data-status={s.status} data-seg={s.i} data-rtf={s.rtf ? s.rtf.toFixed(2) : undefined}>
      {menu && <div className="ls-scrim" onClick={() => setMenu(false)} aria-hidden="true" />}
      {menu && (
        <div className="ls-menu" role="menu">
          {VOICES.map((v) => (
            <button key={v.id} role="menuitemradio" aria-checked={!sys && v.id === s.voice} className={!sys && v.id === s.voice ? 'on' : ''} onClick={() => { n.setVoice(v.id); setMenu(false); }}>
              <span className="ls-menu-name">{v.name}</span><span className="ls-menu-note">{v.note}</span>
              {!sys && v.id === s.voice && <Check size={16} />}
            </button>
          ))}
          <button role="menuitemradio" aria-checked={sys} className={sys ? 'on' : ''} onClick={() => { n.useSystem(); setMenu(false); }}>
            <span className="ls-menu-name">This device's voice</span><span className="ls-menu-note">{bestSystemVoice()?.name || 'built in'} · no download</span>
            {sys && <Check size={16} />}
          </button>
          <button role="menuitemcheckbox" aria-checked={names} className={names ? 'on' : ''} onClick={() => { savePrefs({ names: !names }); setNames(!names); }}>
            <span className="ls-menu-name">Arabic names in an Arabic voice</span><span className="ls-menu-note">{nativeVoice('ar') ? `Names like Khaldūn said by ${nativeVoice('ar').name}` : 'Needs an Arabic voice on this device'}</span>
            {names && <Check size={16} />}
          </button>
          <button role="menuitemcheckbox" aria-checked={s.arabic} className={s.arabic ? 'on' : ''} onClick={() => n.setArabic(!s.arabic)}>
            <span className="ls-menu-name">Read Arabic aloud</span><span className="ls-menu-note">{nativeVoice('ar') ? `Arabic passages in ${nativeVoice('ar').name}` : 'Needs an Arabic voice on this device'}</span>
            {s.arabic && <Check size={16} />}
          </button>
        </div>
      )}

      <div className="ls-top">
        <div className="ls-where">
          <span className="ls-sec">{seg && seg.sec >= 0 ? `${seg.sec + 1}/${heads.length}` : '·'}</span>
          <span className="ls-sec-name">{secName}</span>
        </div>
        <button className={`ls-follow ${s.follow ? 'on' : ''}`} onClick={() => n.setFollow(!s.follow)} aria-pressed={s.follow} aria-label="Follow along" title="Follow along">
          <LocateFixed size={16} /> <span>Follow</span>
        </button>
        <button className="rd-icon ls-x" onClick={onClose} aria-label="Close player"><X size={18} /></button>
      </div>
      <div className="ls-line" aria-hidden="true"><span style={{ transform: `scaleX(${segs.length ? (s.i + (s.status === 'done' ? 1 : 0)) / segs.length : 0})` }} /></div>

      {needsConsent ? (
        <div className="ls-consent">
          {s.status === 'loading' ? (
            <>
              <p className="ls-note"><Loader2 size={14} className="ls-spin" /> Downloading the voice{s.total ? ` · ${mb(s.loaded)} of ${mb(s.total)} MB` : '…'}</p>
              <div className="ls-dl"><span style={{ transform: `scaleX(${s.total ? s.loaded / s.total : 0.02})` }} /></div>
              <p className="ls-small">Once only: it stays on this device for next time.</p>
            </>
          ) : (
            <>
              <p className="ls-note">{s.status === 'error' ? `The natural voice couldn't load (${s.error}).` : `A natural, human-sounding voice that runs on this device. It's a one-time download of about ${modelMB(s.voice)} MB; best on Wi-Fi.`}</p>
              <div className="ls-actions">
                <button className="primary" onClick={() => { started.current = true; n.start(n.s.i || startIndex()); }}><Download size={16} /> {s.status === 'error' ? 'Try again' : `Download & listen`}</button>
                <button onClick={() => { started.current = true; n.useSystem(); n.start(n.s.i || startIndex()); }}>Use this device's voice</button>
              </div>
            </>
          )}
        </div>
      ) : (
        <>
          <div className="ls-controls">
            <button className="ls-rate" onClick={() => n.setRate(RATES[(RATES.indexOf(s.rate) + 1) % RATES.length] || 1)} aria-label={`Speed ${s.rate} times`}>{s.rate}×</button>
            <button className="rd-icon ls-skip" onClick={() => n.prev()} aria-label="Previous paragraph"><SkipBack size={22} /></button>
            <button className="ls-play" onClick={() => (started.current || s.status !== 'idle' ? n.toggle() : begin())} aria-label={playing ? 'Pause' : 'Play'}>
              {s.status === 'buffering' || s.status === 'loading' ? <Loader2 size={26} className="ls-spin" /> : playing ? <Pause size={26} /> : <Play size={26} className="ls-play-i" />}
            </button>
            <button className="rd-icon ls-skip" onClick={() => n.next()} aria-label="Next paragraph"><SkipForward size={22} /></button>
            <button className="ls-voice" onClick={() => setMenu((m) => !m)} aria-haspopup="menu" aria-expanded={menu}>{sys ? 'Device' : voice.name}</button>
          </div>
          {(s.status === 'error' || (s.slow && !sys) || s.status === 'loading' || s.status === 'done') && (
            <p className="ls-msg">
              {s.status === 'error' ? <>Something went wrong: {s.error.replace(/\.$/, '')}.{!sys && <> <button onClick={() => n.useSystem()}>Use this device's voice</button></>}</>
                : s.status === 'loading' ? 'Loading the voice…'
                : s.status === 'done' ? 'Finished. Press play to hear it again.'
                : <>This device makes the natural voice slower than it speaks, so there may be pauses. <button onClick={() => n.useSystem()}>Use this device's voice</button></>}
            </p>
          )}
          {sys && s.status !== 'error' && <p className="ls-msg">Using this device's voice{s.sysVoice ? ` (${s.sysVoice})` : ''}.</p>}
        </>
      )}
    </div>
  );
}
