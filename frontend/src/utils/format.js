const currencyFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

const dateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const monthFormatter = new Intl.DateTimeFormat('pt-BR', {
  month: 'long',
  year: 'numeric',
});

export function formatCurrency(value) {
  return currencyFormatter.format(Number(value || 0));
}

export function formatDate(value) {
  if (!value) return '—';
  return dateFormatter.format(new Date(`${value}T00:00:00`));
}

export function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function currentDate() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function monthLabel(value) {
  if (!value) return '';
  const [year, month] = value.split('-').map(Number);
  return monthFormatter.format(new Date(year, month - 1, 1));
}

export function monthRangeEndingAt(endMonth, count = 6) {
  const [year, month] = endMonth.split('-').map(Number);
  const end = new Date(year, month - 1, 1);
  const start = new Date(year, month - count, 1);
  const format = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  return [format(start), format(end)];
}

export function entryStatusLabel(entry) {
  if (entry.status === 'pending') return 'Pendente';
  return entry.type === 'income' ? 'Recebida' : 'Paga';
}
