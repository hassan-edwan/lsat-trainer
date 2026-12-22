import { useMemo } from 'react';
import { useStore } from '../store.jsx';
import { deepReadings } from '../lib/deep.js';
import { DEBATES } from '../data/debates.js';
import { PageHeader } from '../components/Layout.jsx';

const href = (id) => `#/deep/${encodeURIComponent(id)}`;

/** The arguments the deep readings stage against each other, each with its sides and the readings to read side by side. */
export default function Debates() {
  const { tests, deepQuestions = [], sessions, prefs } = useStore();
  const byId = useMemo(() => new Map(deepReadings(tests, deepQuestions, sessions).map((d) => [d.id, d])), [tests, deepQuestions, sessions]);
  const read = prefs.deepRead || {};
  const debates = useMemo(
    () => DEBATES.map((d) => ({ ...d, readings: d.readings.filter((id) => byId.has(id)) })).filter((d) => d.readings.length),
    [byId],
  );

  return (
    <div className="stack">
      <PageHeader
        title="Debates"
        subtitle="The arguments the deep readings stage. Each gives the question, the sides and who argues them, and the readings where you can follow it. None of them is settled here."
      />
      <div className="small-text"><a href="#/deep">← The reading map</a> · <a href="#/words">Word bank</a></div>
      <div className="db-list">
        {debates.map((d) => (
          <section key={d.id} id={`debate-${d.id}`} className="card db-card">
            <h2 className="db-q">{d.question}</h2>
            <p className="muted db-frame">{d.framing}</p>
            <div className="db-sides">
              {d.sides.map((s, i) => (
                <div key={i} className="db-side">
                  <div className="db-side-label">{s.label}</div>
                  <div className="small-text muted">{s.voices}</div>
                </div>
              ))}
            </div>
            <div className="db-readings">
              <div className="small-text muted">Read it in</div>
              <ul>
                {d.readings.map((id) => (
                  <li key={id}>
                    <a href={href(id)}>{byId.get(id).passage.title}</a>
                    {read[id] && <span className="small-text muted"> ✓</span>}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

/** The debates a reading takes part in, for the foot of the reader. */
export function debatesFor(id) {
  return DEBATES.filter((d) => d.readings.includes(id));
}
