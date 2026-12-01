import { useMemo, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowDown, faArrowUp, faBoxArchive, faBoxOpen, faCirclePlus, faPen } from '@fortawesome/free-solid-svg-icons';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import EntryForm from '../components/EntryForm.jsx';
import { useToast } from '../contexts/ToastContext.jsx';
import { EmptyState, PageFeedback } from '../components/PageFeedback.jsx';
import { useApiResource } from '../hooks/useApiResource.js';
import { archiveEntry, getCategories, getEntries, restoreEntry } from '../services/api.js';
import { currentDate, entryStatusLabel, formatCurrency, formatDate } from '../utils/format.js';

const filters = [
  { id: 'all', label: 'Todos' },
  { id: 'income', label: 'Receitas' },
  { id: 'expense', label: 'Despesas' },
];

export default function EntriesPage({ month, onNavigate }) {
  const notify = useToast();
  const [type, setType] = useState('all');
  const [includeArchived, setIncludeArchived] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const resource = useApiResource(
    () => Promise.all([
      getEntries({
        month,
        type: type === 'all' ? undefined : type,
        include_archived: includeArchived,
      }),
      getCategories({ include_archived: true }),
    ]),
    [month, type, includeArchived],
  );

  const [entries, categories] = resource.data || [];
  const categoryNames = useMemo(
    () => new Map((categories || []).map((category) => [category.id, category.name])),
    [categories],
  );
  const visibleEntries = (entries || []).filter((entry) => (
    entry.description.toLocaleLowerCase('pt-BR').includes(search.toLocaleLowerCase('pt-BR'))
  ));

  function handleArchive(entry) {
    setConfirmation({
      title: 'Arquivar lançamento?',
      message: `Arquivar "${entry.description}"? O registro será mantido no histórico.`,
      confirmLabel: 'Arquivar',
      pendingLabel: 'Arquivando...',
      onConfirm: async () => {
        await archiveEntry(entry.id);
        notify('Lançamento arquivado com sucesso.');
        resource.reload();
      },
    });
  }

  async function handleRestore(entry) {
    try {
      await restoreEntry(entry.id);
      notify('Lançamento restaurado com sucesso.');
      resource.reload();
    } catch (error) {
      notify(error.message, 'error');
    }
  }

  function handleSaved() {
    setFormOpen(false);
    setSelectedEntry(null);
    resource.reload();
  }

  if (resource.loading || resource.error) {
    return <PageFeedback loading={resource.loading} error={resource.error} onRetry={resource.reload} />;
  }

  return (
    <div className="page-stack">
      <section className="page-intro">
        <div>
          <span className="section-eyebrow">SEU HISTÓRICO</span>
          <h2>Receitas e despesas, com clareza.</h2>
          <p>Registre cada movimento e acompanhe o que já aconteceu e o que ainda está previsto.</p>
        </div>
        <button className="button button--primary" type="button" onClick={() => {
          setSelectedEntry(null);
          setFormOpen(true);
        }}>
          <FontAwesomeIcon icon={faCirclePlus} />
          Novo lançamento
        </button>
      </section>

      <section className="panel">
        <div className="toolbar">
          <div className="filter-tabs" role="tablist" aria-label="Filtrar lançamentos">
            {filters.map((filter) => (
              <button
                className={`filter-tab ${type === filter.id ? 'filter-tab--active' : ''}`}
                key={filter.id}
                type="button"
                role="tab"
                aria-selected={type === filter.id}
                onClick={() => setType(filter.id)}
              >
                {filter.label}
              </button>
            ))}
          </div>
          <div className="toolbar-tools">
            <input
              className="search-input"
              type="search"
              placeholder="Buscar lançamento"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Buscar lançamento"
            />
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={includeArchived}
                onChange={(event) => setIncludeArchived(event.target.checked)}
              />
              Histórico arquivado
            </label>
          </div>
        </div>

        {visibleEntries.length ? (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Lançamento</th>
                  <th scope="col">Categoria</th>
                  <th scope="col">Data</th>
                  <th scope="col">Situação</th>
                  <th scope="col" className="align-right">Valor</th>
                  <th scope="col"><span className="visually-hidden">Ações</span></th>
                </tr>
              </thead>
              <tbody>
                {visibleEntries.map((entry) => (
                  <tr className={entry.archived_at ? 'table-row--archived' : ''} key={entry.id}>
                    <td>
                      <div className="table-primary">
                        <span className={`entry-type-mark entry-type-mark--${entry.type}`}>
                          <FontAwesomeIcon icon={entry.type === 'income' ? faArrowDown : faArrowUp} />
                        </span>
                        <div>
                          <strong>{entry.description}</strong>
                          <small>{entry.type === 'income' ? 'Receita' : 'Despesa'}</small>
                        </div>
                      </div>
                    </td>
                    <td>{categoryNames.get(entry.category_id) || 'Categoria arquivada'}</td>
                    <td>{formatDate(entry.date)}</td>
                    <td>
                      <span className={`badge ${entry.archived_at ? 'badge--muted' : entry.status === 'pending' ? 'badge--pending' : 'badge--settled'}`}>
                        {entry.archived_at ? 'Arquivado' : (
                          entry.type === 'expense'
                          && entry.status === 'pending'
                          && entry.date < currentDate()
                            ? 'Atrasada'
                            : entryStatusLabel(entry)
                        )}
                      </span>
                    </td>
                    <td className={`align-right entry-amount entry-amount--${entry.type}`}>
                      {entry.type === 'income' ? '+' : '−'} {formatCurrency(entry.amount)}
                    </td>
                    <td>
                      <div className="row-actions">
                        {!entry.archived_at ? (
                          <>
                            <button
                              className="icon-button"
                              type="button"
                              aria-label={`Editar ${entry.description}`}
                              onClick={() => {
                                setSelectedEntry(entry);
                                setFormOpen(true);
                              }}
                            >
                              <FontAwesomeIcon icon={faPen} />
                            </button>
                            <button
                              className="icon-button icon-button--danger"
                              type="button"
                              aria-label={`Arquivar ${entry.description}`}
                              onClick={() => handleArchive(entry)}
                            >
                              <FontAwesomeIcon icon={faBoxArchive} />
                            </button>
                          </>
                        ) : (
                          <button
                            className="icon-button"
                            type="button"
                            aria-label={`Restaurar ${entry.description}`}
                            onClick={() => handleRestore(entry)}
                          >
                            <FontAwesomeIcon icon={faBoxOpen} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title={search ? 'Nenhum resultado encontrado' : 'Nenhum lançamento neste período'}
            description={search
              ? 'Tente outra busca ou limpe o filtro.'
              : 'Adicione uma receita ou despesa para começar seu acompanhamento.'}
            action={search ? null : (
              <div className="empty-actions">
                <button className="button button--primary" type="button" onClick={() => setFormOpen(true)}>
                  Criar lançamento
                </button>
                {!categories.some((category) => category.archived_at === null) && (
                  <button className="text-button" type="button" onClick={() => onNavigate('categories')}>Criar categoria</button>
                )}
              </div>
            )}
          />
        )}
      </section>

      {formOpen && (
        <EntryForm
          entry={selectedEntry}
          categories={categories}
          month={month}
          onClose={() => {
            setFormOpen(false);
            setSelectedEntry(null);
          }}
          onSaved={handleSaved}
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
