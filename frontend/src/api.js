const AI_SERVICE_URL = import.meta.env.VITE_AI_SERVICE_URL || 'http://localhost:8000';
const OBS_SERVICE_URL = import.meta.env.VITE_OBS_SERVICE_URL || 'http://localhost:3001';

/**
 * Generic fetch wrapper with error handling.
 */
async function request(baseUrl, path, options = {}) {
  const url = `${baseUrl}${path}`;
  const config = {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  };

  const res = await fetch(url, config);

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || `Request failed: ${res.status}`);
  }

  if (res.status === 204) return null;
  return res.json();
}

// ── AI Service API ──────────────────────────────────────────

export const aiApi = {
  // Health
  health: () => request(AI_SERVICE_URL, '/health'),
  config: () => request(AI_SERVICE_URL, '/config'),

  // Prompts
  listPrompts: (skip = 0, limit = 50) =>
    request(AI_SERVICE_URL, `/v1/prompts?skip=${skip}&limit=${limit}`),
  createPrompt: (data) =>
    request(AI_SERVICE_URL, '/v1/prompts', { method: 'POST', body: JSON.stringify(data) }),
  deletePrompt: (id) =>
    request(AI_SERVICE_URL, `/v1/prompts/${id}`, { method: 'DELETE' }),

  // Execution
  execute: (data) =>
    request(AI_SERVICE_URL, '/v1/execute', { method: 'POST', body: JSON.stringify(data) }),
  listExecutions: (skip = 0, limit = 50) =>
    request(AI_SERVICE_URL, `/v1/executions?skip=${skip}&limit=${limit}`),
  getExecution: (id) =>
    request(AI_SERVICE_URL, `/v1/executions/${id}`),

  // Evaluation
  evaluate: (data) =>
    request(AI_SERVICE_URL, '/v1/evaluate', { method: 'POST', body: JSON.stringify(data) }),
  getEvaluations: (executionId) =>
    request(AI_SERVICE_URL, `/v1/evaluations/${executionId}`),
};

// ── Observability Service API ────────────────────────────────

export const obsApi = {
  health: () => request(OBS_SERVICE_URL, '/api/health'),
  getMetrics: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(OBS_SERVICE_URL, `/api/metrics${query ? '?' + query : ''}`);
  },
  getMetricsSummary: () => request(OBS_SERVICE_URL, '/api/metrics/summary'),
  getLogs: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(OBS_SERVICE_URL, `/api/logs${query ? '?' + query : ''}`);
  },
};

export { OBS_SERVICE_URL };
