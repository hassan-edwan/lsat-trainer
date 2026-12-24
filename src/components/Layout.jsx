import { BarChart3, BookOpen, Dumbbell, Search, Settings as SettingsIcon, Sun } from 'lucide-react';
import { useStore } from '../store.jsx';
import { AchievementToaster, LevelBar } from './ProgressWidgets.jsx';

// Four destinations. Each groups related pages, shown as tabs across the top of the page, so the
// sidebar (and the phone's tab bar) stays short and every page is one tap from where you'd look for it.
const DESTINATIONS = [
  { id: 'today', label: 'Today', icon: Sun, hint: 'Your daily plan', tabs: [{ path: '/', label: 'Today' }] },
  {
    id: 'practice', label: 'Practice', icon: Dumbbell, hint: 'Drills, reading, deep reading, full tests and stamina',
    tabs: [
      { path: '/drill', label: 'Drills' },
      { path: '/reading', label: 'Reading' },
      { path: '/deep', label: 'Deep reading' },
      { path: '/library', label: 'Tests', also: ['test'] },
      { path: '/stamina', label: 'Stamina' },
    ],
  },
  {
    id: 'progress', label: 'Progress', icon: BarChart3, hint: 'Your score, what to do next, skills and mistakes',
    tabs: [
      { path: '/stats', label: 'Overview' },
      { path: '/diagnostic', label: 'Skills' },
      { path: '/journal', label: 'Mistakes', badge: 'due' },
    ],
  },
  {
    id: 'settings', label: 'Settings', icon: SettingsIcon, hint: 'Settings, import and backups',
    tabs: [
      { path: '/settings', label: 'Settings' },
      { path: '/import', label: 'Import' },
    ],
  },
];

const tabActive = (tab, section) => (tab.path === '/' ? !section : tab.path === `/${section}` || (tab.also || []).includes(section));
const destinationOf = (section) => DESTINATIONS.find((d) => d.tabs.some((t) => tabActive(t, section))) || DESTINATIONS[0];

function NavLink({ dest, section, badge }) {
  const Icon = dest.icon;
  const active = destinationOf(section).id === dest.id;
  return (
    <a href={`#${dest.tabs[0].path}`} className={`nav-link ${active ? 'active' : ''}`} title={dest.hint}>
      <Icon size={18} strokeWidth={2} aria-hidden="true" />
      <span>{dest.label}</span>
      {badge ? <span className="count" aria-label={`${badge} due`}>{badge}</span> : null}
    </a>
  );
}

/** Tabs across the top of a destination with more than one page. */
function SubTabs({ section, due }) {
  const dest = destinationOf(section);
  if (dest.tabs.length < 2) return null;
  return (
    <nav className="subtabs" aria-label={dest.label}>
      {dest.tabs.map((t) => (
        <a key={t.path} href={`#${t.path}`} className={tabActive(t, section) ? 'active' : ''} aria-current={tabActive(t, section) ? 'page' : undefined}>
          {t.label}
          {t.badge === 'due' && due ? <span className="count">{due}</span> : null}
        </a>
      ))}
    </nav>
  );
}

function ProgressCard() {
  const { prefs, progress } = useStore();
  if (!prefs.gamification) return null;
  const { streak, level, today } = progress;
  const pct = Math.min(100, Math.round((today / prefs.dailyGoal) * 100));
  return (
    <a className="side-progress" href="#/" title="Today">
      <div className="row-between">
        <span className={`streak-pill ${streak.todayDone ? 'lit' : ''}`}><span className="flame">🔥</span>{streak.current} day{streak.current === 1 ? '' : 's'}</span>
        <span className="muted small-text">{today}/{prefs.dailyGoal} today</span>
      </div>
      <div className={`goal-mini ${pct >= 100 ? 'done' : ''}`}><span style={{ width: `${pct}%` }} /></div>
      <LevelBar level={level} compact />
    </a>
  );
}

export function Brand() {
  return (
    <a className="brand" href="#/">
      <span className="brand-mark" aria-hidden="true"><BookOpen size={18} /></span>
      LSAT Trainer
    </a>
  );
}

export default function Layout({ section, children }) {
  const { progress, prefs } = useStore();
  const due = progress.due.length;
  return (
    <div className="app">
      <aside className="sidebar" aria-label="Main navigation">
        <Brand />
        <a className={`side-search ${section === 'search' ? 'active' : ''}`} href="#/search"><Search size={16} /> Search everything</a>
        <ProgressCard />
        <nav className="nav-group" aria-label="Main">
          {DESTINATIONS.map((d) => <NavLink key={d.id} dest={d} section={section} badge={d.id === 'progress' ? due : 0} />)}
        </nav>
      </aside>

      <div className="main">
        <header className="mobile-top">
          <Brand />
          <a className="top-search" href="#/search" aria-label="Search"><Search size={20} /></a>
          {prefs.gamification && (
            <span className={`streak-pill ${progress.streak.todayDone ? 'lit' : ''}`}><span className="flame">🔥</span>{progress.streak.current}</span>
          )}
        </header>
        <main className="page">
          <SubTabs section={section} due={due} />
          {children}
        </main>
      </div>

      <nav className="tabbar" aria-label="Main navigation">
        {DESTINATIONS.map((d) => {
          const Icon = d.icon;
          return (
            <a key={d.id} href={`#${d.tabs[0].path}`} className={destinationOf(section).id === d.id ? 'active' : ''}>
              <Icon size={20} aria-hidden="true" />
              {d.label}
              {d.id === 'progress' && due ? <span className="tab-dot" aria-label={`${due} due`} /> : null}
            </a>
          );
        })}
      </nav>
      <AchievementToaster />
    </div>
  );
}

/** Consistent page title block: what this page is and what to do here. */
export function PageHeader({ eyebrow, title, subtitle, actions }) {
  return (
    <header className="page-header">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        {subtitle && <p className="subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="actions">{actions}</div>}
    </header>
  );
}
