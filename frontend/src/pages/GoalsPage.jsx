import { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBoxArchive, faBoxOpen, faBullseye, faCirclePlus, faPen } from '@fortawesome/free-solid-svg-icons';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Modal from '../components/Modal.jsx';
import { useToast } from '../contexts/ToastContext.jsx';
import { EmptyState, PageFeedback } from '../components/PageFeedback.jsx';
import { useApiResource } from '../hooks/useApiResource.js';
import { archiveGoal, createGoal, getGoals, restoreGoal, updateGoal } from '../services/api.js';
import { formatCurrency, formatDate } from '../utils/format.js';

function GoalForm({ goal, onClose, onSaved }) {
  const notify = useToast();
  const [name, setName] = useState(goal?.name || '');
  const [target, setTarget] = useState(goal?.target_amount || '');
  const [current, setCurrent] = useState(goal?.current_amount || '0');
  const [targetDate, setTargetDate] = useState(goal?.target_date || '');
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    const values = {
      name: name.trim(),
      target_amount: String(target).replace(',', '.'),
      current_amount: String(current || '0').replace(',', '.'),
      target_date: targetDate || null,
    };
    try {
      if (goal) {
        await updateGoal(goal.id, values);
      } else {
        await createGoal(values);
      }
      notify(goal ? 'Meta atualizada com sucesso.' : 'Meta criada com sucesso.');
      onSaved();
    } catch (saveError) {
      notify(saveError.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={goal ? 'Atualizar meta' : 'Nova meta financeira'} onClose={onClose}>
      <form className="form-stack" onSubmit={submit}>
        <label className="form-field">
          <span>Nome da meta</span>
          <input autoFocus maxLength="80" minLength="2" required value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex.: Reserva de emergência" />
        </label>
        <div className="form-grid">
          <label className="form-field">
            <span>Valor desejado (R$)</span>
            <input inputMode="decimal" min="0.01" required step="0.01" type="number" value={target} onChange={(event) => setTarget(event.target.value)} />
          </label>
          <label className="form-field">
            <span>Já guardado (R$)</span>
            <input inputMode="decimal" min="0" required step="0.01" type="number" value={current} onChange={(event) => setCurrent(event.target.value)} />
          </label>
        </div>
        <label className="form-field">
          <span>Prazo (opcional)</span>
          <input type="date" value={targetDate} onChange={(event) => setTargetDate(event.target.value)} />
        </label>
        <p className="form-note">O progresso é atualizado manualmente. Os valores da meta não alteram o saldo dos lançamentos.</p>
        <div className="modal-actions">
          <button className="button button--secondary" type="button" onClick={onClose}>Cancelar</button>
          <button className="button button--primary" disabled={saving} type="submit">{saving ? 'Salvando...' : 'Salvar meta'}</button>
        </div>
      </form>
    </Modal>
  );
}

export default function GoalsPage() {
  const notify = useToast();
  const [formOpen, setFormOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [includeArchived, setIncludeArchived] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const resource = useApiResource(() => getGoals({ include_archived: includeArchived }), [includeArchived]);
  const goals = resource.data || [];

  function handleArchive(goal) {
    setConfirmation({
      title: 'Arquivar meta?',
      message: `Arquivar a meta "${goal.name}"?`,
      confirmLabel: 'Arquivar',
      pendingLabel: 'Arquivando...',
      onConfirm: async () => {
        await archiveGoal(goal.id);
        notify('Meta arquivada com sucesso.');
        resource.reload();
      },
    });
  }

  async function handleRestore(goal) {
    try {
      await restoreGoal(goal.id);
      notify('Meta restaurada com sucesso.');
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
          <span className="section-eyebrow">PLANOS QUE IMPORTAM</span>
          <h2>O futuro se constrói aos poucos.</h2>
          <p>Defina seus objetivos e atualize o valor guardado sempre que quiser.</p>
        </div>
        <button className="button button--primary" type="button" onClick={() => setFormOpen(true)}>
          <FontAwesomeIcon icon={faCirclePlus} />
          Nova meta
        </button>
      </section>

      <div className="toolbar toolbar--simple">
        <span className="muted-text">{goals.length} {goals.length === 1 ? 'meta' : 'metas'}</span>
        <label className="checkbox-label">
          <input type="checkbox" checked={includeArchived} onChange={(event) => setIncludeArchived(event.target.checked)} />
          Mostrar arquivadas
        </label>
      </div>

      {goals.length ? (
        <section className="goal-grid" aria-label="Metas financeiras">
          {goals.map((goal) => {
            const progress = Number(goal.current_amount) / Number(goal.target_amount) * 100;
            const completed = progress >= 100;
            return (
              <article className={`panel goal-card ${goal.archived_at ? 'goal-card--archived' : ''}`} key={goal.id}>
                <div className="goal-card-top">
                  <span className="goal-icon"><FontAwesomeIcon icon={faBullseye} /></span>
                  <div className="row-actions">
                    {!goal.archived_at ? (
                      <>
                        <button className="icon-button" type="button" aria-label={`Atualizar meta ${goal.name}`} onClick={() => {
                          setSelected(goal);
                          setFormOpen(true);
                        }}>
                          <FontAwesomeIcon icon={faPen} />
                        </button>
                        <button className="icon-button icon-button--danger" type="button" aria-label={`Arquivar meta ${goal.name}`} onClick={() => handleArchive(goal)}>
                          <FontAwesomeIcon icon={faBoxArchive} />
                        </button>
                      </>
                    ) : (
                      <button className="icon-button" type="button" aria-label={`Restaurar meta ${goal.name}`} onClick={() => handleRestore(goal)}>
                        <FontAwesomeIcon icon={faBoxOpen} />
                      </button>
                    )}
                  </div>
                </div>
                <h3>{goal.name}</h3>
                {goal.target_date && <p className="goal-deadline">Prazo: {formatDate(goal.target_date)}</p>}
                {goal.archived_at && <span className="badge badge--muted">Arquivada</span>}
                <div className="goal-progress-copy">
                  <strong>{formatCurrency(goal.current_amount)}</strong>
                  <span>de {formatCurrency(goal.target_amount)}</span>
                </div>
                <div
                  className="progress-track progress-track--large"
                  role="progressbar"
                  aria-label={`Progresso da meta ${goal.name}`}
                  aria-valuemin="0"
                  aria-valuemax="100"
                  aria-valuenow={Math.min(progress, 100)}
                >
                  <span className={`progress-fill progress-fill--goal ${completed ? 'progress-fill--complete' : ''}`} style={{ width: `${Math.min(progress, 100)}%` }} />
                </div>
                <p className="goal-progress-label">{completed ? 'Meta alcançada!' : `${Math.min(progress, 100).toFixed(0)}% do caminho`}</p>
              </article>
            );
          })}
        </section>
      ) : (
        <section className="panel">
          <EmptyState
            title="Toda conquista começa com um plano"
            description="Crie uma meta para acompanhar uma reserva, uma viagem ou outro objetivo importante."
            action={<button className="button button--primary" type="button" onClick={() => setFormOpen(true)}>Criar primeira meta</button>}
          />
        </section>
      )}
      {formOpen && (
        <GoalForm
          goal={selected}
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
