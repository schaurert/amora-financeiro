import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowDown,
  faArrowUp,
  faBell,
  faCirclePlus,
  faWallet,
} from '@fortawesome/free-solid-svg-icons';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApiResource } from '../hooks/useApiResource.js';
import {
  getBudgets,
  getDashboard,
  getEntries,
  getGoals,
  getReport,
} from '../services/api.js';
import { formatCurrency, formatDate, monthLabel, monthRangeEndingAt } from '../utils/format.js';
import { EmptyState, PageFeedback } from '../components/PageFeedback.jsx';
import StatCard from '../components/StatCard.jsx';

export default function DashboardPage({ month, onNavigate }) {
  const [startMonth] = monthRangeEndingAt(month, 6);
  const resource = useApiResource(
    () => Promise.all([
      getDashboard(month),
      getBudgets(month),
      getGoals(),
      getEntries({ month }),
      getReport(startMonth, month),
    ]),
    [month, startMonth],
  );
  const [summary, budgets, goals, entries, report] = resource.data || [];

  if (resource.loading || resource.error) {
    return <PageFeedback loading={resource.loading} error={resource.error} onRetry={resource.reload} />;
  }

  const recentEntries = entries.slice(0, 5);
  const overdueCount = summary.overdue_expenses_count;
  const chartData = report.monthly.map((item) => ({
    ...item,
    label: monthLabel(item.month).replace(' de ', ' '),
    receitas: Number(item.received_income),
    despesas: Number(item.paid_expenses),
  }));

  return (
    <div className="page-stack">
      <section className="welcome-strip">
        <div>
          <span className="section-eyebrow">SEU RESUMO</span>
          <h2>Um olhar gentil sobre suas finanças.</h2>
          <p>Dados reais dos seus lançamentos em {monthLabel(month)}.</p>
        </div>
        <button className="button button--primary" type="button" onClick={() => onNavigate('entries')}>
          <FontAwesomeIcon icon={faCirclePlus} />
          Novo lançamento
        </button>
      </section>

      {overdueCount > 0 && (
        <div className="notice notice--warning" role="status">
          <FontAwesomeIcon icon={faBell} aria-hidden="true" />
          <span>
            Você tem {overdueCount} {overdueCount === 1 ? 'despesa vencida' : 'despesas vencidas'}
            {' '}em aberto, somando {formatCurrency(summary.overdue_expenses)}.
          </span>
          <button type="button" onClick={() => onNavigate('entries')}>Ver lançamentos</button>
        </div>
      )}

      <section className="stats-grid" aria-label="Resumo financeiro do mês">
        <StatCard
          label="Saldo realizado"
          value={formatCurrency(summary.balance)}
          icon={faWallet}
          tone={summary.balance < 0 ? 'red' : 'wine'}
          detail="Recebido menos despesas pagas"
        />
        <StatCard
          label="Receitas recebidas"
          value={formatCurrency(summary.received_income)}
          icon={faArrowDown}
          tone="green"
          detail="Valores já recebidos"
        />
        <StatCard
          label="Despesas pagas"
          value={formatCurrency(summary.paid_expenses)}
          icon={faArrowUp}
          tone="rose"
          detail="Valores já pagos"
        />
        <StatCard
          label="Previsto a receber"
          value={formatCurrency(summary.expected_income)}
          icon={faArrowDown}
          tone="sand"
          detail={`${formatCurrency(summary.pending_expenses)} em despesas pendentes`}
        />
      </section>

      <section className="content-grid content-grid--wide">
        <article className="panel chart-panel">
          <div className="panel-heading">
            <div>
              <span className="section-eyebrow">MOVIMENTO</span>
              <h2>Receitas e despesas</h2>
            </div>
            <span className="panel-period">Últimos 6 meses</span>
          </div>
          {chartData.some((item) => item.receitas > 0 || item.despesas > 0) ? (
            <div className="chart-wrap">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 12, right: 6, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="#efe7e2" strokeDasharray="4 5" vertical={false} />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#8b7b7e', fontSize: 11 }} />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#8b7b7e', fontSize: 11 }}
                    tickFormatter={(value) => `R$ ${value}`}
                  />
                  <Tooltip formatter={(value) => formatCurrency(value)} />
                  <Legend />
                  <Bar dataKey="receitas" name="Receitas recebidas" fill="#80977a" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="despesas" name="Despesas pagas" fill="#b87987" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              title="Seu gráfico começa com seus lançamentos"
              description="Quando você registrar receitas ou despesas, o histórico aparecerá aqui."
              action={<button className="text-button" type="button" onClick={() => onNavigate('entries')}>Registrar lançamento</button>}
            />
          )}
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <span className="section-eyebrow">PLANEJAMENTO</span>
              <h2>Orçamentos do mês</h2>
            </div>
            <button className="text-button" type="button" onClick={() => onNavigate('budgets')}>Ver todos</button>
          </div>
          {budgets.length ? (
            <div className="mini-list">
              {budgets.slice(0, 4).map((budget) => (
                <div className="budget-mini" key={budget.id}>
                  <div className="budget-mini-top">
                    <span>{budget.category_name}</span>
                    <strong>{formatCurrency(budget.spent_amount)} <small>/ {formatCurrency(budget.amount)}</small></strong>
                  </div>
                  <div className="progress-track">
                    <span
                      className={`progress-fill ${Number(budget.percent_used) >= 100 ? 'progress-fill--over' : ''}`}
                      style={{ width: `${Math.min(Number(budget.percent_used), 100)}%` }}
                    />
                  </div>
                  <p>{formatCurrency(budget.pending_amount)} pendente</p>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="Nenhum orçamento cadastrado"
              description="Defina limites mensais para acompanhar suas despesas por categoria."
              action={<button className="text-button" type="button" onClick={() => onNavigate('budgets')}>Criar orçamento</button>}
            />
          )}
        </article>
      </section>

      <section className="content-grid">
        <article className="panel">
          <div className="panel-heading">
            <div>
              <span className="section-eyebrow">MOVIMENTAÇÕES</span>
              <h2>Lançamentos recentes</h2>
            </div>
            <button className="text-button" type="button" onClick={() => onNavigate('entries')}>Ver todos</button>
          </div>
          {recentEntries.length ? (
            <div className="entry-list">
              {recentEntries.map((entry) => (
                <div className="entry-row" key={entry.id}>
                  <span className={`entry-type-mark entry-type-mark--${entry.type}`}>
                    <FontAwesomeIcon icon={entry.type === 'income' ? faArrowDown : faArrowUp} />
                  </span>
                  <div className="entry-row-main">
                    <strong>{entry.description}</strong>
                    <span>{formatDate(entry.date)} · {entry.status === 'pending' ? 'Pendente' : entry.type === 'income' ? 'Recebida' : 'Paga'}</span>
                  </div>
                  <strong className={`entry-amount entry-amount--${entry.type}`}>
                    {entry.type === 'income' ? '+' : '−'} {formatCurrency(entry.amount)}
                  </strong>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="Ainda sem lançamentos"
              description="Seus registros aparecerão aqui assim que forem adicionados."
              action={<button className="text-button" type="button" onClick={() => onNavigate('entries')}>Adicionar lançamento</button>}
            />
          )}
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <span className="section-eyebrow">SEUS PLANOS</span>
              <h2>Metas financeiras</h2>
            </div>
            <button className="text-button" type="button" onClick={() => onNavigate('goals')}>Ver metas</button>
          </div>
          {goals.length ? (
            <div className="mini-list">
              {goals.slice(0, 3).map((goal) => {
                const percent = Math.min(Number(goal.current_amount) / Number(goal.target_amount) * 100, 100);
                return (
                  <div className="goal-mini" key={goal.id}>
                    <div className="budget-mini-top">
                      <strong>{goal.name}</strong>
                      <span>{percent.toFixed(0)}%</span>
                    </div>
                    <div className="progress-track">
                      <span className="progress-fill progress-fill--goal" style={{ width: `${percent}%` }} />
                    </div>
                    <p>{formatCurrency(goal.current_amount)} de {formatCurrency(goal.target_amount)}</p>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState
              title="Que tal escolher um plano?"
              description="Crie uma meta e acompanhe seu progresso com calma."
              action={<button className="text-button" type="button" onClick={() => onNavigate('goals')}>Criar meta</button>}
            />
          )}
        </article>
      </section>
    </div>
  );
}
