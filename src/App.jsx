import { lazy, Suspense, useEffect, useState } from 'react';
import { StoreProvider, useStore } from './store.jsx';
import Home from './pages/Home.jsx';
import Today from './pages/Today.jsx';
import Layout from './components/Layout.jsx';
// Pages other than Today and the library load on first visit, so the first screen downloads less.
const ImportPage = lazy(() => import('./pages/ImportPage.jsx'));
const TestDetail = lazy(() => import('./pages/TestDetail.jsx'));
const SessionPage = lazy(() => import('./pages/SessionPage.jsx'));
const DrillBuilder = lazy(() => import('./pages/DrillBuilder.jsx'));
const Reading = lazy(() => import('./pages/Reading.jsx'));
const Deep = lazy(() => import('./pages/Deep.jsx'));
const Words = lazy(() => import('./pages/Words.jsx'));
const Search = lazy(() => import('./pages/Search.jsx'));
const Network = lazy(() => import('./pages/Network.jsx'));
const Journal = lazy(() => import('./pages/Journal.jsx'));
const Stats = lazy(() => import('./pages/Stats.jsx'));
const Settings = lazy(() => import('./pages/Settings.jsx'));
const Diagnostic = lazy(() => import('./pages/Diagnostic.jsx'));
const Stamina = lazy(() => import('./pages/Stamina.jsx'));

function useHashRoute() {
  const read = () => window.location.hash.replace(/^#/, '') || '/';
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const onChange = () => setRoute(read());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

function Shell() {
  const route = useHashRoute();
  const { loaded } = useStore();
  const [, section, id] = route.split('/');
  useEffect(() => { if (section !== 'deep' || !id) window.scrollTo(0, 0); }, [section, id]);

  // The test interface takes over the whole screen, like test day.
  if (section === 'session' && id) {
    return loaded ? <Suspense fallback={<div className="loading">Loading…</div>}><SessionPage key={id} id={id} /></Suspense> : <div className="loading">Loading…</div>;
  }
  if (!loaded) return <div className="loading">Loading…</div>;

  let page;
  if (section === 'import') page = <ImportPage />;
  else if (section === 'test' && id) page = <TestDetail id={decodeURIComponent(id)} />;
  else if (section === 'drill') page = <DrillBuilder />;
  else if (section === 'reading') page = <Reading id={id && decodeURIComponent(id)} />;
  else if (section === 'deep') page = <Deep id={id} />;
  else if (section === 'words') page = <Words id={id && decodeURIComponent(id)} />;
  else if (section === 'search') page = <Search />;
  else if (section === 'network') page = <Network key={id || 'all'} shelf={id} />;
  else if (section === 'diagnostic') page = <Diagnostic />;
  else if (section === 'stamina') page = <Stamina />;
  else if (section === 'journal') page = <Journal />;
  else if (section === 'stats') page = <Stats />;
  else if (section === 'settings') page = <Settings />;
  else if (section === 'library') page = <Home />;
  else page = <Today />;

  return <Layout section={section}><div key={`${section}/${id || ''}`} className="route-in"><Suspense fallback={<div className="loading">Loading…</div>}>{page}</Suspense></div></Layout>;
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
