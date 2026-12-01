import { useState } from 'react';
import { createEntry, updateEntry } from '../services/api.js';
import { useToast } from '../contexts/ToastContext.jsx';
import Modal from './Modal.jsx';

export default function EntryForm({ entry, categories, month, onClose, onSaved }) {
  const notify = useToast();
  const [type, setType] = useState(entry?.type || 'expense');
  const [description, setDescription] = useState(entry?.description || '');
  const [amount, setAmount] = useState(entry?.amount || '');
  const [categoryId, setCategoryId] = useState(entry?.category_id || '');
  const [date, setDate] = useState(entry?.date || `${month}-01`);
  const [status, setStatus] = useState(entry?.status || 'pending');
  const [saving, setSaving] = useState(false);

  const availableCategories = categories.filter((category) => (
    category.type === type
    && (category.archived_at === null || category.id === entry?.category_id)
  ));

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    const payload = {
      type,
      description: description.trim(),
      amount: amount.replace(',', '.'),
      category_id: categoryId,
      date,
      status,
    };

    try {
      if (entry) {
        const { type: _type, ...changes } = payload;
        await updateEntry(entry.id, changes);
      } else {
        await createEntry(payload);
      }
      notify(entry ? 'Lançamento atualizado com sucesso.' : 'Lançamento criado com sucesso.');
      onSaved();
    } catch (saveError) {
      notify(saveError.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={entry ? 'Editar lançamento' : 'Novo lançamento'} onClose={onClose}>
      <form className="form-stack" onSubmit={handleSubmit}>
        {!entry && (
          <label className="form-field">
            <span>Tipo</span>
            <select value={type} onChange={(event) => {
              setType(event.target.value);
              setCategoryId('');
            }}>
              <option value="expense">Despesa</option>
              <option value="income">Receita</option>
            </select>
          </label>
        )}
        <label className="form-field">
          <span>Descrição</span>
          <input
            autoFocus
            maxLength="120"
            minLength="2"
            required
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Ex.: Conta de energia"
          />
        </label>
        <div className="form-grid">
          <label className="form-field">
            <span>Valor (R$)</span>
            <input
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
          <label className="form-field">
            <span>
              {type === 'income'
                ? status === 'pending' ? 'Data prevista' : 'Data de recebimento'
                : status === 'pending' ? 'Vencimento' : 'Data do pagamento'}
            </span>
            <input
              required
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </label>
        </div>
        <label className="form-field">
          <span>Categoria</span>
          <select
            required
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
          >
            <option value="">Selecione uma categoria</option>
            {availableCategories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}{category.archived_at ? ' (arquivada)' : ''}
              </option>
            ))}
          </select>
          {availableCategories.length === 0 && (
            <small>Crie uma categoria antes de registrar este lançamento.</small>
          )}
        </label>
        <label className="form-field">
          <span>Situação</span>
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="pending">Pendente</option>
            <option value="settled">{type === 'income' ? 'Recebida' : 'Paga'}</option>
          </select>
        </label>
        <div className="modal-actions">
          <button className="button button--secondary" type="button" onClick={onClose}>
            Cancelar
          </button>
          <button className="button button--primary" disabled={saving || !availableCategories.length} type="submit">
            {saving ? 'Salvando...' : 'Salvar lançamento'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
