import { useState, useEffect } from 'react';
import { aiApi } from '../api';

export default function ExecutionHistory() {
  const [executions, setExecutions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedExecution, setSelectedExecution] = useState(null);
  const [evaluations, setEvaluations] = useState([]);
  const [loadingEvals, setLoadingEvals] = useState(false);

  useEffect(() => {
    loadExecutions();
  }, []);

  async function loadExecutions() {
    try {
      const data = await aiApi.listExecutions(0, 100);
      setExecutions(data);
    } catch (err) {
      console.error('Failed to load executions:', err);
    } finally {
      setLoading(false);
    }
  }

  async function viewExecution(exec) {
    setSelectedExecution(exec);
    setEvaluations([]);

    if (exec.status === 'success') {
      setLoadingEvals(true);
      try {
        const data = await aiApi.getEvaluations(exec.id);
        setEvaluations(data);
      } catch (err) {
        console.error('Failed to load evaluations:', err);
      } finally {
        setLoadingEvals(false);
      }
    }
  }

  function formatDate(ts) {
    if (!ts) return '-';
    return new Date(ts).toLocaleString();
  }

  function getScoreClass(score) {
    if (score >= 0.7) return 'high';
    if (score >= 0.4) return 'medium';
    return 'low';
  }

  if (loading) {
    return (
      <div className="fade-in">
        <div className="page-header">
          <h2>📋 Execution History</h2>
          <p>Browse past prompt executions and their results.</p>
        </div>
        <div className="loading-overlay">
          <span className="spinner" /> Loading executions...
        </div>
      </div>
    );
  }

  return (
    <div className="fade-in">
      <div className="page-header">
        <div className="flex items-center justify-between">
          <div>
            <h2>📋 Execution History</h2>
            <p>Browse past prompt executions and their results.</p>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={loadExecutions}>
            🔄 Refresh
          </button>
        </div>
      </div>

      {selectedExecution ? (
        /* Detail View */
        <div>
          <button
            className="btn btn-secondary btn-sm mb-md"
            onClick={() => setSelectedExecution(null)}
          >
            ← Back to List
          </button>

          <div className="playground-layout">
            {/* Left - Input */}
            <div className="playground-panel">
              <div className="card">
                <div className="card-header">
                  <span className="card-title">Input</span>
                  <span className={`badge ${selectedExecution.status === 'success' ? 'badge-success' : 'badge-error'}`}>
                    {selectedExecution.status}
                  </span>
                </div>
                {selectedExecution.system_prompt && (
                  <div className="form-group">
                    <label className="form-label">System Prompt</label>
                    <div className="response-panel" style={{ minHeight: 'auto' }}>
                      {selectedExecution.system_prompt}
                    </div>
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">User Prompt</label>
                  <div className="response-panel" style={{ minHeight: 'auto' }}>
                    {selectedExecution.user_prompt}
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="card-header">
                  <span className="card-title">Metadata</span>
                </div>
                <div style={{ display: 'grid', gap: 'var(--space-sm)' }}>
                  <div className="flex justify-between">
                    <span className="text-secondary text-sm">Model</span>
                    <code className="text-sm">{selectedExecution.model}</code>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-secondary text-sm">Latency</span>
                    <span className="text-sm">{selectedExecution.latency_ms?.toFixed(0)} ms</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-secondary text-sm">Total Tokens</span>
                    <span className="text-sm">{selectedExecution.total_tokens}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-secondary text-sm">Temperature</span>
                    <span className="text-sm">{selectedExecution.temperature}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-secondary text-sm">Time</span>
                    <span className="text-sm">{formatDate(selectedExecution.created_at)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right - Output */}
            <div className="playground-panel">
              <div className="card" style={{ flex: 1 }}>
                <div className="card-header">
                  <span className="card-title">Response</span>
                </div>
                <div className="response-panel">
                  {selectedExecution.response || selectedExecution.error_message || 'No response'}
                </div>
              </div>

              {/* Evaluations */}
              {loadingEvals ? (
                <div className="card">
                  <div className="loading-overlay">
                    <span className="spinner" /> Loading evaluations...
                  </div>
                </div>
              ) : evaluations.length > 0 ? (
                <div className="card">
                  <div className="card-header">
                    <span className="card-title">Evaluation Scores</span>
                  </div>
                  <div className="eval-scores">
                    {evaluations.map((ev) => (
                      <div key={ev.id} className="eval-score-item">
                        <div className={`eval-score-value ${getScoreClass(ev.score)}`}>
                          {(ev.score * 100).toFixed(0)}%
                        </div>
                        <div className="eval-score-label">{ev.criteria}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : (
        /* List View */
        <div className="card">
          {executions.length > 0 ? (
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Model</th>
                    <th>Prompt Preview</th>
                    <th>Status</th>
                    <th>Latency</th>
                    <th>Tokens</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {executions.map((exec) => (
                    <tr key={exec.id}>
                      <td className="text-xs text-mono">{formatDate(exec.created_at)}</td>
                      <td><code className="text-xs">{exec.model}</code></td>
                      <td className="truncate" style={{ maxWidth: '250px' }}>
                        {exec.user_prompt}
                      </td>
                      <td>
                        <span className={`badge ${exec.status === 'success' ? 'badge-success' : 'badge-error'}`}>
                          {exec.status}
                        </span>
                      </td>
                      <td>{exec.latency_ms?.toFixed(0) || '-'} ms</td>
                      <td>{exec.total_tokens || '-'}</td>
                      <td>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => viewExecution(exec)}
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              <span className="empty-icon">📋</span>
              <p>No executions yet. Go to the Prompt Playground to execute your first prompt!</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
