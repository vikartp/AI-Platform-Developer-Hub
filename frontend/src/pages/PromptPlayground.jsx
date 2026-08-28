import { useState, useEffect } from 'react';
import { aiApi } from '../api';

export default function PromptPlayground() {
  // Form state
  const [systemPrompt, setSystemPrompt] = useState('');
  const [userPrompt, setUserPrompt] = useState('');
  const [model, setModel] = useState('');
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(1024);

  // Execution state
  const [executing, setExecuting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  // Evaluation state
  const [evaluating, setEvaluating] = useState(false);
  const [evaluations, setEvaluations] = useState([]);

  // Saved prompts
  const [savedPrompts, setSavedPrompts] = useState([]);
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [promptName, setPromptName] = useState('');

  // LLM Config
  const [config, setConfig] = useState(null);

  // Active tab for the right panel
  const [rightTab, setRightTab] = useState('response');

  useEffect(() => {
    loadConfig();
    loadPrompts();
  }, []);

  async function loadConfig() {
    try {
      const data = await aiApi.config();
      setConfig(data);
      setModel(data.default_model);
    } catch (err) {
      console.error('Failed to load config:', err);
    }
  }

  async function loadPrompts() {
    try {
      const data = await aiApi.listPrompts();
      setSavedPrompts(data);
    } catch (err) {
      console.error('Failed to load prompts:', err);
    }
  }

  async function handleExecute() {
    if (!userPrompt.trim()) return;

    setExecuting(true);
    setError(null);
    setResult(null);
    setEvaluations([]);
    setRightTab('response');

    try {
      const data = await aiApi.execute({
        system_prompt: systemPrompt || undefined,
        user_prompt: userPrompt,
        model: model || undefined,
        temperature,
        max_tokens: maxTokens,
      });
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setExecuting(false);
    }
  }

  async function handleEvaluate() {
    if (!result || result.status !== 'success') return;

    setEvaluating(true);
    setRightTab('evaluation');

    try {
      const data = await aiApi.evaluate({
        execution_id: result.id,
        criteria: ['relevance', 'coherence', 'helpfulness'],
      });
      setEvaluations(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setEvaluating(false);
    }
  }

  async function handleSavePrompt() {
    if (!promptName.trim() || !userPrompt.trim()) return;

    try {
      await aiApi.createPrompt({
        name: promptName,
        system_prompt: systemPrompt || undefined,
        user_prompt: userPrompt,
      });
      setPromptName('');
      setShowSaveDialog(false);
      loadPrompts();
    } catch (err) {
      setError(err.message);
    }
  }

  function loadSavedPrompt(prompt) {
    setSystemPrompt(prompt.system_prompt || '');
    setUserPrompt(prompt.user_prompt);
    setResult(null);
    setEvaluations([]);
  }

  async function handleDeletePrompt(id) {
    try {
      await aiApi.deletePrompt(id);
      loadPrompts();
    } catch (err) {
      setError(err.message);
    }
  }

  function getScoreClass(score) {
    if (score >= 0.7) return 'high';
    if (score >= 0.4) return 'medium';
    return 'low';
  }

  return (
    <div className="fade-in">
      <div className="page-header">
        <h2>🧪 Prompt Playground</h2>
        <p>Craft, test, and evaluate prompts against your configured LLM.</p>
      </div>

      {/* Config bar */}
      {config && (
        <div className="card mb-md" style={{ padding: 'var(--space-sm) var(--space-lg)' }}>
          <div className="flex items-center justify-between gap-md" style={{ flexWrap: 'wrap' }}>
            <div className="flex items-center gap-md">
              <span className="text-sm text-secondary">Base URL:</span>
              <code className="text-sm text-mono">{config.base_url}</code>
            </div>
            <div className="flex items-center gap-md">
              <span className="text-sm text-secondary">Default Model:</span>
              <code className="text-sm text-mono">{config.default_model}</code>
            </div>
            <div className="flex items-center gap-sm">
              <span className={`badge ${config.api_key_set ? 'badge-success' : 'badge-error'}`}>
                {config.api_key_set ? '🔑 Key Set' : '⚠️ No Key'}
              </span>
            </div>
          </div>
        </div>
      )}

      <div className="playground-layout">
        {/* Left Panel — Input */}
        <div className="playground-panel">
          {/* Saved Prompts */}
          {savedPrompts.length > 0 && (
            <div className="card">
              <div className="card-header">
                <span className="card-title">📁 Saved Prompts</span>
              </div>
              <div className="flex flex-col gap-sm" style={{ maxHeight: '150px', overflowY: 'auto' }}>
                {savedPrompts.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-sm">
                    <button
                      className="btn btn-secondary btn-sm"
                      style={{ flex: 1, justifyContent: 'flex-start' }}
                      onClick={() => loadSavedPrompt(p)}
                    >
                      {p.name}
                    </button>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDeletePrompt(p.id)}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Prompt Input */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">Prompt</span>
              <div className="flex gap-sm">
                {showSaveDialog ? (
                  <div className="flex gap-sm items-center">
                    <input
                      className="form-input"
                      placeholder="Prompt name..."
                      value={promptName}
                      onChange={(e) => setPromptName(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSavePrompt()}
                      style={{ width: '160px' }}
                    />
                    <button className="btn btn-success btn-sm" onClick={handleSavePrompt}>
                      Save
                    </button>
                    <button className="btn btn-secondary btn-sm" onClick={() => setShowSaveDialog(false)}>
                      ✕
                    </button>
                  </div>
                ) : (
                  <button className="btn btn-secondary btn-sm" onClick={() => setShowSaveDialog(true)}>
                    💾 Save
                  </button>
                )}
              </div>
            </div>

            <div className="panel-section">
              <div className="form-group">
                <label className="form-label">System Prompt (Optional)</label>
                <textarea
                  className="form-textarea"
                  placeholder="You are a helpful AI assistant..."
                  value={systemPrompt}
                  onChange={(e) => setSystemPrompt(e.target.value)}
                  rows={3}
                  style={{ minHeight: '80px' }}
                />
              </div>

              <div className="form-group">
                <label className="form-label">User Prompt</label>
                <textarea
                  className="form-textarea"
                  placeholder="Enter your prompt here..."
                  value={userPrompt}
                  onChange={(e) => setUserPrompt(e.target.value)}
                  rows={6}
                />
              </div>
            </div>
          </div>

          {/* Parameters */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">⚙️ Parameters</span>
            </div>
            <div className="params-bar">
              <div className="form-group">
                <label className="form-label">Model</label>
                <input
                  className="form-input"
                  placeholder="e.g. openai/gpt-4o-mini"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Temperature: {temperature}</label>
                <input
                  type="range"
                  className="form-input"
                  min="0"
                  max="2"
                  step="0.1"
                  value={temperature}
                  onChange={(e) => setTemperature(parseFloat(e.target.value))}
                  style={{ padding: '4px' }}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Max Tokens</label>
                <input
                  type="number"
                  className="form-input"
                  min="1"
                  max="128000"
                  value={maxTokens}
                  onChange={(e) => setMaxTokens(parseInt(e.target.value, 10))}
                />
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-md">
            <button
              className="btn btn-primary btn-lg"
              onClick={handleExecute}
              disabled={executing || !userPrompt.trim()}
              style={{ flex: 1 }}
            >
              {executing ? (
                <>
                  <span className="spinner" /> Executing...
                </>
              ) : (
                '▶ Execute Prompt'
              )}
            </button>
            {result && result.status === 'success' && (
              <button
                className="btn btn-success btn-lg"
                onClick={handleEvaluate}
                disabled={evaluating}
              >
                {evaluating ? (
                  <>
                    <span className="spinner" /> Evaluating...
                  </>
                ) : (
                  '📊 Evaluate'
                )}
              </button>
            )}
          </div>
        </div>

        {/* Right Panel — Response & Evaluation */}
        <div className="playground-panel">
          {/* Tabs */}
          <div className="tabs">
            <button
              className={`tab ${rightTab === 'response' ? 'active' : ''}`}
              onClick={() => setRightTab('response')}
            >
              Response
            </button>
            <button
              className={`tab ${rightTab === 'evaluation' ? 'active' : ''}`}
              onClick={() => setRightTab('evaluation')}
              disabled={evaluations.length === 0 && !evaluating}
            >
              Evaluation
            </button>
            <button
              className={`tab ${rightTab === 'metadata' ? 'active' : ''}`}
              onClick={() => setRightTab('metadata')}
              disabled={!result}
            >
              Metadata
            </button>
          </div>

          {error && (
            <div className="card" style={{ borderColor: 'var(--color-error)' }}>
              <p style={{ color: 'var(--color-error)' }}>❌ {error}</p>
            </div>
          )}

          {/* Response Tab */}
          {rightTab === 'response' && (
            <div className="card" style={{ flex: 1 }}>
              <div className="card-header">
                <span className="card-title">LLM Response</span>
                {result && (
                  <span className={`badge ${result.status === 'success' ? 'badge-success' : 'badge-error'}`}>
                    {result.status}
                  </span>
                )}
              </div>
              <div className={`response-panel ${!result ? 'empty' : ''}`}>
                {executing ? (
                  <div className="loading-overlay">
                    <span className="spinner" />
                    Waiting for LLM response...
                  </div>
                ) : result ? (
                  result.response || result.error_message || 'No response'
                ) : (
                  'Execute a prompt to see the response here...'
                )}
              </div>
            </div>
          )}

          {/* Evaluation Tab */}
          {rightTab === 'evaluation' && (
            <div className="card" style={{ flex: 1 }}>
              <div className="card-header">
                <span className="card-title">Evaluation Scores</span>
              </div>
              {evaluating ? (
                <div className="loading-overlay">
                  <span className="spinner" />
                  Running evaluation...
                </div>
              ) : evaluations.length > 0 ? (
                <div className="eval-scores">
                  {evaluations.map((ev) => (
                    <div key={ev.id} className="eval-score-item">
                      <div className={`eval-score-value ${getScoreClass(ev.score)}`}>
                        {(ev.score * 100).toFixed(0)}%
                      </div>
                      <div className="eval-score-label">{ev.criteria}</div>
                      {ev.reasoning && (
                        <div className="eval-score-reasoning">{ev.reasoning}</div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <span className="empty-icon">📊</span>
                  <p>Run an evaluation to see scores here.</p>
                </div>
              )}
            </div>
          )}

          {/* Metadata Tab */}
          {rightTab === 'metadata' && result && (
            <div className="card" style={{ flex: 1 }}>
              <div className="card-header">
                <span className="card-title">Execution Metadata</span>
              </div>
              <div style={{ display: 'grid', gap: 'var(--space-sm)' }}>
                <div className="flex justify-between items-center">
                  <span className="text-secondary text-sm">Execution ID</span>
                  <code className="text-sm text-mono">{result.id}</code>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-secondary text-sm">Model</span>
                  <code className="text-sm text-mono">{result.model}</code>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-secondary text-sm">Latency</span>
                  <span className="text-sm">{result.latency_ms?.toFixed(0)} ms</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-secondary text-sm">Prompt Tokens</span>
                  <span className="text-sm">{result.prompt_tokens}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-secondary text-sm">Completion Tokens</span>
                  <span className="text-sm">{result.completion_tokens}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-secondary text-sm">Total Tokens</span>
                  <span className="text-sm font-bold">{result.total_tokens}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-secondary text-sm">Temperature</span>
                  <span className="text-sm">{result.temperature}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-secondary text-sm">Max Tokens</span>
                  <span className="text-sm">{result.max_tokens}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
