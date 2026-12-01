const API_URL = (
  import.meta.env.VITE_API_URL
  || (import.meta.env.DEV ? 'http://127.0.0.1:8000' : '')
).replace(/\/+$/, '');

async function request(path, options = {}) {
  if (!API_URL) {
    throw new Error('URL da API não configurada. Defina VITE_API_URL nas variáveis do frontend.');
  }

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    });
  } catch (error) {
    throw new Error('Não foi possível conectar à API. Verifique se o backend está em execução.', {
      cause: error,
    });
  }

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const detail = payload?.detail;
    const message = Array.isArray(detail)
      ? detail.map((item) => item.msg).join(' ')
      : detail || `A API respondeu com o status ${response.status}.`;
    throw new Error(message);
  }

  return response.status === 204 ? null : payload;
}

function queryString(params) {
  const values = Object.entries(params).filter(([, value]) => value !== undefined && value !== '');
  return values.length ? `?${new URLSearchParams(values).toString()}` : '';
}

function jsonBody(method, value) {
  return { method, body: JSON.stringify(value) };
}

export function getApiHealth() {
  return request('/api/health');
}

export function getDashboard(month) {
  return request(`/api/dashboard${queryString({ month })}`);
}

export function getEntries({ month, type, include_archived = false, start_date, end_date } = {}) {
  return request(`/api/entries${queryString({ month, type, include_archived, start_date, end_date })}`);
}

export function createEntry(entry) {
  return request('/api/entries', jsonBody('POST', entry));
}

export function updateEntry(id, changes) {
  return request(`/api/entries/${encodeURIComponent(id)}`, jsonBody('PATCH', changes));
}

export function archiveEntry(id) {
  return request(`/api/entries/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function restoreEntry(id) {
  return request(`/api/entries/${encodeURIComponent(id)}/restore`, { method: 'POST' });
}

export function getCategories({ type, include_archived = false } = {}) {
  return request(`/api/categories${queryString({ type, include_archived })}`);
}

export function createCategory(category) {
  return request('/api/categories', jsonBody('POST', category));
}

export function updateCategory(id, changes) {
  return request(`/api/categories/${encodeURIComponent(id)}`, jsonBody('PATCH', changes));
}

export function archiveCategory(id) {
  return request(`/api/categories/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function restoreCategory(id) {
  return request(`/api/categories/${encodeURIComponent(id)}/restore`, { method: 'POST' });
}

export function getBudgets(month, include_archived = false) {
  return request(`/api/budgets${queryString({ month, include_archived })}`);
}

export function createBudget(budget) {
  return request('/api/budgets', jsonBody('POST', budget));
}

export function updateBudget(id, changes) {
  return request(`/api/budgets/${encodeURIComponent(id)}`, jsonBody('PATCH', changes));
}

export function archiveBudget(id) {
  return request(`/api/budgets/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function restoreBudget(id) {
  return request(`/api/budgets/${encodeURIComponent(id)}/restore`, { method: 'POST' });
}

export function getGoals({ include_archived = false } = {}) {
  return request(`/api/goals${queryString({ include_archived })}`);
}

export function createGoal(goal) {
  return request('/api/goals', jsonBody('POST', goal));
}

export function updateGoal(id, changes) {
  return request(`/api/goals/${encodeURIComponent(id)}`, jsonBody('PATCH', changes));
}

export function archiveGoal(id) {
  return request(`/api/goals/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function restoreGoal(id) {
  return request(`/api/goals/${encodeURIComponent(id)}/restore`, { method: 'POST' });
}

export function getReport(startMonth, endMonth) {
  return request(`/api/reports${queryString({ start_month: startMonth, end_month: endMonth })}`);
}
