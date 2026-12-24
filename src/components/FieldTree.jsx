import { BookOpen } from 'lucide-react';
import { Ring } from './DeepReaderKit.jsx';

/**
 * The fields as one branching tree: a trunk for all readings, a branch for each shelf, and the fields as its leaves,
 * each with its icon and a ring showing how much of it has been read. Tapping a leaf opens that field's map.
 */
export default function FieldTree({ map, groups, read, tid, icons, isFresh, onPick }) {
  const total = map.ids.length;
  const done = map.ids.filter((x) => read.has(x)).length;
  return (
    <nav className="ft" aria-label="Fields">
      <div className="ft-root">
        <Ring value={total ? done / total : 0} color="var(--accent)" size={34} stroke={3}>
          <BookOpen size={15} />
        </Ring>
        <span><b>All readings</b><small>{done}/{total} read</small></span>
      </div>
      <div className="ft-trunk">
        {groups.map((g) => {
          const ts = map.tracks.filter((t) => (t.group || 'other') === g.id);
          if (!ts.length) return null;
          return (
            <section key={g.id} className="ft-shelf">
              <h3 className="ft-shelf-name">{g.title}</h3>
              <div className="ft-leaves" role="tablist" aria-label={g.title}>
                {ts.map((t) => {
                  const n = t.ids.filter((x) => read.has(x)).length;
                  const I = icons[t.id] || BookOpen;
                  return (
                    <button key={t.id} role="tab" aria-selected={t.id === tid}
                      className={`ft-leaf ${t.id === tid ? 'on' : ''} ${isFresh(t) ? 'fresh' : ''}`}
                      style={{ '--track': t.color }} onClick={() => onPick(t.id)}>
                      <Ring value={t.ids.length ? n / t.ids.length : 0} color={t.color} size={52} stroke={3}>
                        <I size={20} strokeWidth={1.9} />
                      </Ring>
                      <span className="ft-leaf-name">{t.short || t.title.split(':')[0]}</span>
                      <small className="ft-leaf-count">{n}/{t.ids.length}</small>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </nav>
  );
}
