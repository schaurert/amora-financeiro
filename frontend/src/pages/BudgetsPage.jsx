import { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBoxArchive, faBoxOpen, faCirclePlus, faPen } from '@fortawesome/free-solid-svg-icons';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Modal from '../components/Modal.jsx';
import { useToast } from '../contexts/ToastContext.jsx';
import { EmptyState, PageFeedback } from '../components/PageFeedback.jsx';
import { useApiResource } from '../hooks/useApiResource.js';
import {
  archiveBudget,
  createBudget,
  getBudgets,
  getCategories,
  restoreBudget,
  updateBudget,
} from '../services/api.js';
import { formatCurrency } from '../utils/format.js';

function BudgetForm({ budget, categories, month, onClose, onSaved }) {
  const notify = useToast();
  const [categoryId, setCategoryId] = useState(budget?.category_id || '');
  const [amount, setAmount] = useState(budget?.amount || '');
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    try {
      if (budget) {
        await updateBudget(budget.id, { amount: String(amount).replace(',', '.') });
      } else {
        await createBudget({
          category_id: categoryId,
          month,
          amount: String(amount).replace(',', '.'),
        });
      }
      notify(budget ? 'Orçamento atualizado com sucesso.' : 'Orçamento criado com sucesso.');
      onSaved();
    } catch (saveError) {
      notify(saveError.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={budget ? 'Editar orçamento' : 'Novo orçamento'} onClose={onClose}>
      <form className="form-stack" onSubmit={submit}>
        {!budget && (
          <label className="form-field">
            <span>Categoria de despesa</span>
            <select required value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
              <option value="">Selecione uma categoria</option>
              {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
          </label>
        )}
        {!budget && <div className="form-note">Período: {month}</div>}
        <label className="form-field">
          <span>Limite mensal (R$)</span>
          <input
            autoFocus
            inputMode="decimal"
            min="0.01"
            required
            step="0.01"
            type="number"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            placeholder="0,00"
          />
        </label>
        <div className="modal-actions">
          <button className="button button--secondary" type="button" onClick={onClose}>Cancelar</button>
          <button className="button button--primary" disabled={saving || (!budget && !categories.length)} type="submit">
            {saving ? 'Salvando...' : 'Salvar orçamento'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function BudgetsPage({ month }) {
  const notify = useToast();
  const [formOpen, setFormOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [includeArchived, setIncludeArchived] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const resource = useApiResource(
    () => Promise.all([
      getBudgets(month, includeArchived),
      getCategories({ type: 'expense' }),
    ]),
    [month, includeArchived],
  );
  const [budgets, categories] = resource.data || [];

  function handleArchive(budget) {
    setConfirmation({
      title: 'Arquivar orçamento?',
      message: `Arquivar o orçamento de ${budget.category_name} para ${month}?`,
      confirmLabel: 'Arquivar',
      pendingLabel: 'Arquivando...',
      onConfirm: async () => {
        await archiveBudget(budget.id);
        notify('Orçamento arquivado com sucesso.');
        resource.reload();
      },
    });
  }

  async function handleRestore(budget) {
    try {
      await restoreBudget(budget.id);
      notify('Orçamento restaurado com sucesso.');
      resource.reload();
    } catch (error) {
      notify(error.message, 'error');
    }
  }

  function saved() {
    setFormOpen(false);
    setSelected(null);
    resource.reload();
  }

  if (resource.loading || resource.error) {
    return <PageFeedback loading={resource.loading} error={resource.error} onRetry={resource.reload} />;
  }

  return (
    <div className="page-stack">
      <section className="page-intro">
        <div>
          <span className="section-eyebrow">PLANEJE COM LEVEZA</span>
          <h2>Orçamentos por categoria.</h2>
          <p>Compare o que já foi pago com o que ainda está pendente em {month}.</p>
        </div>
        <button className="button button--primary" type="button" onClick={() => setFormOpen(true)}>
          <FontAwesomeIcon icon={faCirclePlus} />
          Novo orçamento
        </button>
      </section>

      <div className="toolbar toolbar--simple">
        <span className="muted-text">Limites mensais por categoria; valores pendentes não contam como pagos.</span>
        <label className="checkbox-label">
          <input type="checkbox" checked={includeArchived} onChange={(event) => setIncludeArchived(event.target.checked)} />
          Mostrar arquivados
        </label>
      </div>
      {budgets.length ? (
        <section className="budget-grid" aria-label="Orçamentos do mês">
          {budgets.map((budget) => {
            const percent = Number(budget.percent_used);
            return (
              <article className="panel budget-card" key={budget.id}>
                <div className="budget-card-heading">
                  <div>
                    <span className="section-eyebrow">CATEGORIA</span>
                    <h3>{budget.category_name}</h3>
                    {budget.archived_at && <span className="badge badge--muted">Arquivado</span>}
                  </div>
                  <div className="row-actions">
                    {budget.archived_at ? (
                      <button className="icon-button" type="button" aria-label={`Restaurar orçamento de ${budget.category_name}`} onClick={() => handleRestore(budget)}>
                        <FontAwesomeIcon icon={faBoxOpen} />
                      </button>
                    ) : (
                      <>
                        <button className="icon-button" type="button" aria-label={`Editar orçamento de ${budget.category_name}`} onClick={() => {
                          setSelected(budget);
                          setFormOpen(true);
                        }}>
                          <FontAwesomeIcon icon={faPen} />
                        </button>
                        <button className="icon-button icon-button--danger" type="button" aria-label={`Arquivar orçamento de ${budget.category_name}`} onClick={() => handleArchive(budget)}>
                          <FontAwesomeIcon icon={faBoxArchive} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
                <div className="budget-amounts">
                  <div>
                    <span>Pago</span>
                    <strong>{formatCurrency(budget.spent_amount)}</strong>
                  </div>
                  <div className="budget-amount-target">
                    <span>Limite</span>
                    <strong>{formatCurrency(budget.amount)}</strong>
                  </div>
                </div>
                <div
                  className="progress-track progress-track--large"
                  role="progressbar"
                  aria-label={`Uso do orçamento de ${budget.category_name}`}
                  aria-valuemin="0"
                  aria-valuemax="100"
                  aria-valuenow={Math.min(percent, 100)}
                >
                  <span
                    className={`progress-fill ${percent >= 100 ? 'progress-fill--over' : ''}`}
                    style={{ width: `${Math.min(percent, 100)}%` }}
                  />
                </div>
                <div className="budget-card-footer">
                  <span>{percent.toFixed(0)}% utilizado</span>
                  <span>{formatCurrency(budget.pending_amount)} pendente</span>
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        <section className="panel">
          <EmptyState
            title="Nenhum orçamento para este mês"
            description="Crie limites por categoria para acompanhar suas despesas pagas e pendentes."
            action={(
              <button className="button button--primary" type="button" onClick={() => setFormOpen(true)}>
                Criar primeiro orçamento
              </button>
            )}
          />
        </section>
      )}
      {!categories.length && (
        <p className="form-note">Cadastre primeiro uma categoria de despesa na seção Categorias.</p>
      )}
      {formOpen && (
        <BudgetForm
          budget={selected}
          categories={categories}
          month={month}
          onClose={() => {
            setFormOpen(false);
            setSelected(null);
          }}
          onSaved={saved}
        />
      )}
      {confirmation && (
        <ConfirmDialog
          {...confirmation}
          onClose={() => setConfirmation(null)}
        />
      )}
    </div>
  );
}
