import { useEffect, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowDown, faArrowUp, faChartPie } from '@fortawesome/free-solid-svg-icons';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EmptyState, PageFeedback } from '../components/PageFeedback.jsx';
import StatCard from '../components/StatCard.jsx';
import { useApiResource } from '../hooks/useApiResource.js';
import { getReport } from '../services/api.js';
import { formatCurrency, monthLabel, monthRangeEndingAt } from '../utils/format.js';

const chartColors = ['#8d4c61', '#b66f80', '#c7927c', '#9a778a', '#a58d73', '#789b7b', '#a9897a'];

export default function ReportsPage({ month }) {
  const [defaultStartMonth] = monthRangeEndingAt(month, 6);
  const [startMonth, setStartMonth] = useState(defaultStartMonth);

  useEffect(() => {
    setStartMonth(defaultStartMonth);
  }, [defaultStartMonth]);

  const resource = useApiResource(
    () => getReport(startMonth, month),
    [startMonth, month],
  );

  if (resource.loading || resource.error) {
    return <PageFeedback loading={resource.loading} error={resource.error} onRetry={resource.reload} />;
  }

  const report = resource.data;
  const monthlyData = report.monthly.map((item) => ({
    ...item,
    label: monthLabel(item.month).replace(' de ', ' '),
    receitas: Number(item.received_income),
    despesas: Number(item.paid_expenses),
  }));
  const categoryData = report.expenses_by_category.map((item) => ({
    ...item,
    value: Number(item.amount),
  }));

  return (
    <div className="page-stack">
      <section className="page-intro">
        <div>
          <span className="section-eyebrow">SEUS NÚMEROS, COM CONTEXTO</span>
          <h2>Relatórios para enxergar padrões.</h2>
          <p>Resumo de valores liquidados e previstos no período escolhido.</p>
        </div>
        <label className="form-field report-period">
          <span>De</span>
          <input
            type="month"
            max={month}
            value={startMonth}
            onChange={(event) => setStartMonth(event.target.value)}
          />
        </label>
      </section>

      <section className="stats-grid stats-grid--three" aria-label="Resumo do período">
        <StatCard label="Receitas recebidas" value={formatCurrency(report.received_income)} icon={faArrowDown} tone="green" />
        <StatCard label="Despesas pagas" value={formatCurrency(report.paid_expenses)} icon={faArrowUp} tone="rose" />
        <StatCard label="Saldo realizado" value={formatCurrency(report.balance)} icon={faChartPie} tone={report.balance < 0 ? 'red' : 'wine'} />
      </section>

      <div className="report-period-caption">
        Período: <strong>{monthLabel(report.start_month)} a {monthLabel(report.end_month)}</strong>
        <span>·</span>
        {formatCurrency(report.expected_income)} a receber
        <span>·</span>
        {formatCurrency(report.pending_expenses)} em despesas pendentes
      </div>

      <section className="content-grid content-grid--wide">
        <article className="panel chart-panel">
          <div className="panel-heading">
            <div>
              <span className="section-eyebrow">EVOLUÇÃO</span>
              <h2>Movimentação por mês</h2>
            </div>
          </div>
          {monthlyData.some((item) => item.receitas > 0 || item.despesas > 0) ? (
            <div className="chart-wrap chart-wrap--large">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData} margin={{ top: 12, right: 6, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="#efe7e2" strokeDasharray="4 5" vertical={false} />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#8b7b7e', fontSize: 11 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#8b7b7e', fontSize: 11 }} tickFormatter={(value) => `R$ ${value}`} />
                  <Tooltip formatter={(value) => formatCurrency(value)} />
                  <Legend />
                  <Bar dataKey="receitas" name="Receitas recebidas" fill="#80977a" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="despesas" name="Despesas pagas" fill="#b87987" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState title="Ainda não há movimentações neste período" description="Os gráficos serão calculados a partir dos seus lançamentos reais." />
          )}
        </article>

        <article className="panel chart-panel">
          <div className="panel-heading">
            <div>
              <span className="section-eyebrow">DESPESAS PAGAS</span>
              <h2>Por categoria</h2>
            </div>
          </div>
          {categoryData.length ? (
            <>
              <div className="chart-wrap chart-wrap--pie">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      dataKey="value"
                      nameKey="category_name"
                      innerRadius={62}
                      outerRadius={96}
                      paddingAngle={3}
                    >
                      {categoryData.map((item, index) => (
                        <Cell key={item.category_id} fill={chartColors[index % chartColors.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => formatCurrency(value)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="category-legend">
                {categoryData.map((item, index) => (
                  <div className="category-legend-row" key={item.category_id}>
                    <span className="legend-dot" style={{ backgroundColor: chartColors[index % chartColors.length] }} />
                    <span>{item.category_name}</span>
                    <strong>{formatCurrency(item.amount)}</strong>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <EmptyState title="Sem despesas pagas para agrupar" description="Despesas pendentes ficam separadas e não são contabilizadas como realizadas." />
          )}
        </article>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <span className="section-eyebrow">DETALHAMENTO</span>
            <h2>Resumo mensal</h2>
          </div>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Mês</th>
                <th scope="col" className="align-right">Recebido</th>
                <th scope="col" className="align-right">Pago</th>
                <th scope="col" className="align-right">Saldo realizado</th>
                <th scope="col" className="align-right">Previsto a receber</th>
                <th scope="col" className="align-right">Despesas pendentes</th>
              </tr>
            </thead>
            <tbody>
              {report.monthly.map((item) => (
                <tr key={item.month}>
                  <td className="table-cell-strong">{monthLabel(item.month)}</td>
                  <td className="align-right entry-amount--income">{formatCurrency(item.received_income)}</td>
                  <td className="align-right entry-amount--expense">{formatCurrency(item.paid_expenses)}</td>
                  <td className="align-right table-cell-strong">{formatCurrency(Number(item.received_income) - Number(item.paid_expenses))}</td>
                  <td className="align-right">{formatCurrency(item.expected_income)}</td>
                  <td className="align-right">{formatCurrency(item.pending_expenses)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
