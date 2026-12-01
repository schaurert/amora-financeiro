import { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBoxArchive, faBoxOpen, faCirclePlus, faPen } from '@fortawesome/free-solid-svg-icons';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Modal from '../components/Modal.jsx';
import { useToast } from '../contexts/ToastContext.jsx';
import { EmptyState, PageFeedback } from '../components/PageFeedback.jsx';
import { useApiResource } from '../hooks/useApiResource.js';
import {
  archiveCategory,
  createCategory,
  getCategories,
  restoreCategory,
  updateCategory,
} from '../services/api.js';

function CategoryForm({ category, onClose, onSaved }) {
  const notify = useToast();
  const [name, setName] = useState(category?.name || '');
  const [type, setType] = useState(category?.type || 'expense');
  const [color, setColor] = useState(category?.color || '#8D4C61');
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    try {
      if (category) {
        await updateCategory(category.id, { name: name.trim(), color });
      } else {
        await createCategory({ name: name.trim(), type, color });
      }
      notify(category ? 'Categoria atualizada com sucesso.' : 'Categoria criada com sucesso.');
      onSaved();
    } catch (saveError) {
      notify(saveError.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={category ? 'Editar categoria' : 'Nova categoria'} onClose={onClose}>
      <form className="form-stack" onSubmit={submit}>
        {!category && (
          <label className="form-field">
            <span>Tipo</span>
            <select value={type} onChange={(event) => setType(event.target.value)}>
              <option value="expense">Despesa</option>
              <option value="income">Receita</option>
            </select>
          </label>
        )}
        <label className="form-field">
          <span>Nome</span>
          <input autoFocus maxLength="40" minLength="2" required value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex.: Bem-estar" />
        </label>
        <label className="form-field form-field--color">
          <span>Cor de identificação</span>
          <input type="color" value={color} onChange={(event) => setColor(event.target.value)} />
        </label>
        <div className="modal-actions">
          <button className="button button--secondary" type="button" onClick={onClose}>Cancelar</button>
          <button className="button button--primary" disabled={saving} type="submit">{saving ? 'Salvando...' : 'Salvar categoria'}</button>
        </div>
      </form>
    </Modal>
  );
}

export default function CategoriesPage() {
  const notify = useToast();
  const [includeArchived, setIncludeArchived] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const resource = useApiResource(
    () => getCategories({ include_archived: includeArchived }),
    [includeArchived],
  );
  const categories = resource.data || [];

  function handleArchive(category) {
    setConfirmation({
      title: 'Arquivar categoria?',
      message: `Arquivar "${category.name}"? Os lançamentos anteriores serão mantidos.`,
      confirmLabel: 'Arquivar',
      pendingLabel: 'Arquivando...',
      onConfirm: async () => {
        await archiveCategory(category.id);
        notify('Categoria arquivada com sucesso.');
        resource.reload();
      },
    });
  }

  async function handleRestore(category) {
    try {
      await restoreCategory(category.id);
      notify('Categoria restaurada com sucesso.');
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

  const groups = [
    { type: 'income', title: 'Receitas' },
    { type: 'expense', title: 'Despesas' },
  ];

  return (
    <div className="page-stack">
      <section className="page-intro">
        <div>
          <span className="section-eyebrow">ORGANIZE SEUS REGISTROS</span>
          <h2>Categorias do seu jeito.</h2>
          <p>Use categorias para entender melhor de onde vem e para onde vai seu dinheiro.</p>
        </div>
        <button className="button button--primary" type="button" onClick={() => setFormOpen(true)}>
          <FontAwesomeIcon icon={faCirclePlus} />
          Nova categoria
        </button>
      </section>

      <div className="toolbar toolbar--simple">
        <span className="muted-text">As categorias padrão podem ser editadas e arquivadas.</span>
        <label className="checkbox-label">
          <input type="checkbox" checked={includeArchived} onChange={(event) => setIncludeArchived(event.target.checked)} />
          Mostrar arquivadas
        </label>
      </div>
      <div className="category-grid">
        {groups.map((group) => {
          const items = categories.filter((category) => category.type === group.type);
          return (
            <section className="panel category-panel" key={group.type}>
              <div className="panel-heading">
                <div>
                  <span className="section-eyebrow">{group.type === 'income' ? 'ENTRADAS' : 'SAÍDAS'}</span>
                  <h2>{group.title}</h2>
                </div>
                <span className={`type-pill type-pill--${group.type}`}>{items.length}</span>
              </div>
              {items.length ? (
                <div className="category-list">
                  {items.map((category) => (
                    <div className={`category-row ${category.archived_at ? 'category-row--archived' : ''}`} key={category.id}>
                      <span className="category-swatch" style={{ backgroundColor: category.color }} />
                      <div className="category-row-copy">
                        <strong>{category.name}</strong>
                        <small>{category.archived_at ? 'Arquivada · histórico preservado' : group.title.slice(0, -1)}</small>
                      </div>
                      <div className="row-actions">
                        {!category.archived_at ? (
                          <>
                          <button className="icon-button" type="button" aria-label={`Editar categoria ${category.name}`} onClick={() => {
                            setSelected(category);
                            setFormOpen(true);
                          }}>
                            <FontAwesomeIcon icon={faPen} />
                          </button>
                          <button className="icon-button icon-button--danger" type="button" aria-label={`Arquivar categoria ${category.name}`} onClick={() => handleArchive(category)}>
                            <FontAwesomeIcon icon={faBoxArchive} />
                          </button>
                          </>
                        ) : (
                          <button className="icon-button" type="button" aria-label={`Restaurar categoria ${category.name}`} onClick={() => handleRestore(category)}>
                            <FontAwesomeIcon icon={faBoxOpen} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState title={`Sem categorias de ${group.title.toLowerCase()}`} description="Adicione uma categoria para organizar seus registros." />
              )}
            </section>
          );
        })}
      </div>
      {formOpen && (
        <CategoryForm
          category={selected}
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
