import { lazy, Suspense, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBullseye,
  faChartPie,
  faChartSimple,
  faCoins,
  faFolderOpen,
  faHeart,
  faReceipt,
} from '@fortawesome/free-solid-svg-icons';
import ApiConnectionStatus from './components/ApiConnectionStatus.jsx';
import { currentMonth, monthLabel } from './utils/format.js';

const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'));
const EntriesPage = lazy(() => import('./pages/EntriesPage.jsx'));
const BudgetsPage = lazy(() => import('./pages/BudgetsPage.jsx'));
const GoalsPage = lazy(() => import('./pages/GoalsPage.jsx'));
const ReportsPage = lazy(() => import('./pages/ReportsPage.jsx'));
const CategoriesPage = lazy(() => import('./pages/CategoriesPage.jsx'));

const navigation = [
  { id: 'dashboard', label: 'Visão geral', icon: faChartPie },
  { id: 'entries', label: 'Lançamentos', icon: faReceipt },
  { id: 'budgets', label: 'Orçamentos', icon: faCoins },
  { id: 'goals', label: 'Metas', icon: faBullseye },
  { id: 'reports', label: 'Relatórios', icon: faChartSimple },
  { id: 'categories', label: 'Categorias', icon: faFolderOpen },
];

const pageComponents = {
  dashboard: DashboardPage,
  entries: EntriesPage,
  budgets: BudgetsPage,
  goals: GoalsPage,
  reports: ReportsPage,
  categories: CategoriesPage,
};

export default function App() {
  const [page, setPage] = useState('dashboard');
  const [month, setMonth] = useState(currentMonth());
  const ActivePage = pageComponents[page];
  const showMonthPicker = ['dashboard', 'entries', 'budgets', 'reports'].includes(page);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand app-brand" href="#inicio" aria-label="Amora, início">
          <span className="brand-mark" aria-hidden="true">
            <FontAwesomeIcon icon={faHeart} />
          </span>
          <span>amora</span>
        </a>
        <p className="sidebar-caption">SEU ESPAÇO FINANCEIRO</p>
        <nav className="side-nav" aria-label="Navegação principal">
          {navigation.map((item) => (
            <button
              className={`nav-item ${page === item.id ? 'nav-item--active' : ''}`}
              key={item.id}
              type="button"
              onClick={() => setPage(item.id)}
              aria-current={page === item.id ? 'page' : undefined}
            >
              <FontAwesomeIcon icon={item.icon} aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-note">
          <span className="sidebar-note-icon" aria-hidden="true">✦</span>
          <p>Pequenos passos também levam longe.</p>
        </div>
        <div className="sidebar-footer">Com carinho, amora.</div>
      </aside>

      <main className="main-panel">
        <header className="app-topbar">
          <div className="topbar-title">
            <span className="topbar-kicker">SEU ESPAÇO FINANCEIRO</span>
            <h1>{navigation.find((item) => item.id === page)?.label}</h1>
          </div>
          <div className="topbar-actions">
            {showMonthPicker && (
              <label className="month-picker">
                <span>Período</span>
                <input
                  type="month"
                  value={month}
                  onChange={(event) => setMonth(event.target.value)}
                  aria-label="Selecionar mês"
                />
              </label>
            )}
            <ApiConnectionStatus />
          </div>
        </header>
        <div className="page-content">
          <Suspense fallback={<div className="feedback-card">Abrindo seção...</div>}>
            <ActivePage
              month={month}
              onMonthChange={setMonth}
              onNavigate={setPage}
            />
          </Suspense>
        </div>
        <footer className="app-footer">
          <span>{monthLabel(month)}</span>
          <span>Um passo de cada vez.</span>
        </footer>
      </main>
    </div>
  );
}
