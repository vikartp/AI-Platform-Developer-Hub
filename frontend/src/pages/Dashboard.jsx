import { useState, useEffect, useCallback } from 'react';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { obsApi } from '../api';
import { useSocket } from '../hooks';

const CHART_COLORS = ['#6366f1', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const { connected, lastMetric, lastLog } = useSocket();

  const fetchData = useCallback(async () => {
    try {
      const [summaryRes, logsRes] = await Promise.all([
        obsApi.getMetricsSummary(),
        obsApi.getLogs({ limit: 50 }),
      ]);
      setSummary(summaryRes.data);
      setLogs(logsRes.data);
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  // Real-time updates
  useEffect(() => {
    if (lastLog) {
      setLogs((prev) => [lastLog, ...prev].slice(0, 100));
    }
  }, [lastLog]);

  useEffect(() => {
    if (lastMetric) {
      fetchData(); // Refresh summary when new metric arrives
    }
  }, [lastMetric, fetchData]);

  function formatTime(ts) {
    if (!ts) return '-';
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }

  function formatChartTime(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  if (loading) {
    return (
      <div className="fade-in">
        <div className="page-header">
          <h2>📊 Observability Dashboard</h2>
          <p>Real-time AI infrastructure metrics and logs.</p>
        </div>
        <div className="loading-overlay">
          <span className="spinner" /> Loading dashboard data...
        </div>
      </div>
    );
  }

  const latencyData = summary?.latencyOverTime?.map((item) => ({
    time: formatChartTime(item._id),
    latency: Math.round(item.avgLatency),
    requests: item.count,
    tokens: Math.round(item.avgTokens),
  })) || [];

  const modelData = summary?.modelBreakdown?.map((item) => ({
    name: item._id,
    requests: item.count,
    avgLatency: Math.round(item.avgLatency),
    totalTokens: item.totalTokens,
  })) || [];

  const statusData = [
    { name: 'Success', value: summary?.successCount || 0 },
    { name: 'Error', value: summary?.errorCount || 0 },
  ].filter((d) => d.value > 0);

  return (
    <div className="fade-in">
      <div className="page-header">
        <div className="flex items-center justify-between">
          <div>
            <h2>📊 Observability Dashboard</h2>
            <p>Real-time AI infrastructure metrics and logs.</p>
          </div>
          <div className="flex items-center gap-md">
            <span className="flex items-center gap-sm text-sm">
              <span className={connected ? 'live-dot' : ''} style={!connected ? { width: 8, height: 8, background: 'var(--color-error)', borderRadius: '50%', display: 'inline-block' } : {}} />
              {connected ? 'Live' : 'Disconnected'}
            </span>
            <button className="btn btn-secondary btn-sm" onClick={fetchData}>
              🔄 Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        <button className={`tab ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveTab('overview')}>
          Overview
        </button>
        <button className={`tab ${activeTab === 'logs' ? 'active' : ''}`} onClick={() => setActiveTab('logs')}>
          Live Logs
        </button>
      </div>

      {activeTab === 'overview' && (
        <>
          {/* Metric Cards */}
          <div className="metrics-grid">
            <div className="card metric-card primary">
              <div className="card-header">
                <span className="card-title">Total Requests</span>
                <span className="metric-icon">📡</span>
              </div>
              <div className="card-value">{summary?.totalRequests || 0}</div>
              <div className="card-subtitle">All-time executions</div>
            </div>

            <div className="card metric-card success">
              <div className="card-header">
                <span className="card-title">Success Rate</span>
                <span className="metric-icon">✅</span>
              </div>
              <div className="card-value">
                {summary?.totalRequests > 0
                  ? ((summary.successCount / summary.totalRequests) * 100).toFixed(1)
                  : 0}%
              </div>
              <div className="card-subtitle">{summary?.successCount || 0} successful</div>
            </div>

            <div className="card metric-card warning">
              <div className="card-header">
                <span className="card-title">Avg Latency</span>
                <span className="metric-icon">⏱️</span>
              </div>
              <div className="card-value">{summary?.avgLatencyMs || 0}<span className="text-sm text-secondary"> ms</span></div>
              <div className="card-subtitle">Per request average</div>
            </div>

            <div className="card metric-card accent">
              <div className="card-header">
                <span className="card-title">Total Tokens</span>
                <span className="metric-icon">🔤</span>
              </div>
              <div className="card-value">{(summary?.totalTokens || 0).toLocaleString()}</div>
              <div className="card-subtitle">All-time usage</div>
            </div>

            <div className="card metric-card error">
              <div className="card-header">
                <span className="card-title">Error Rate</span>
                <span className="metric-icon">⚠️</span>
              </div>
              <div className="card-value">{summary?.errorRate || 0}%</div>
              <div className="card-subtitle">{summary?.errorCount || 0} errors</div>
            </div>
          </div>

          {/* Charts */}
          <div className="charts-grid">
            {/* Latency Over Time */}
            <div className="card">
              <div className="card-header">
                <span className="card-title">Latency Over Time (24h)</span>
              </div>
              {latencyData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={latencyData}>
                    <defs>
                      <linearGradient id="latencyGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                    <XAxis dataKey="time" stroke="var(--text-tertiary)" fontSize={12} />
                    <YAxis stroke="var(--text-tertiary)" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '8px',
                        color: 'var(--text-primary)',
                      }}
                    />
                    <Area type="monotone" dataKey="latency" stroke="#6366f1" fill="url(#latencyGrad)" name="Avg Latency (ms)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="empty-state">
                  <span className="empty-icon">📈</span>
                  <p>No data yet. Execute some prompts to see latency trends.</p>
                </div>
              )}
            </div>

            {/* Request Volume */}
            <div className="card">
              <div className="card-header">
                <span className="card-title">Request Volume (24h)</span>
              </div>
              {latencyData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={latencyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                    <XAxis dataKey="time" stroke="var(--text-tertiary)" fontSize={12} />
                    <YAxis stroke="var(--text-tertiary)" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '8px',
                        color: 'var(--text-primary)',
                      }}
                    />
                    <Bar dataKey="requests" fill="#06b6d4" radius={[4, 4, 0, 0]} name="Requests" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="empty-state">
                  <span className="empty-icon">📊</span>
                  <p>No data yet.</p>
                </div>
              )}
            </div>

            {/* Model Breakdown */}
            <div className="card">
              <div className="card-header">
                <span className="card-title">Model Breakdown</span>
              </div>
              {modelData.length > 0 ? (
                <div>
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie
                        data={modelData}
                        dataKey="requests"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                      >
                        {modelData.map((_, index) => (
                          <Cell key={index} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          background: 'var(--bg-card)',
                          border: '1px solid var(--border-color)',
                          borderRadius: '8px',
                          color: 'var(--text-primary)',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="mt-md">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Model</th>
                          <th>Requests</th>
                          <th>Avg Latency</th>
                          <th>Total Tokens</th>
                        </tr>
                      </thead>
                      <tbody>
                        {modelData.map((m, i) => (
                          <tr key={i}>
                            <td><code className="text-sm">{m.name}</code></td>
                            <td>{m.requests}</td>
                            <td>{m.avgLatency} ms</td>
                            <td>{m.totalTokens?.toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="empty-state">
                  <span className="empty-icon">🤖</span>
                  <p>No model data yet.</p>
                </div>
              )}
            </div>

            {/* Status Distribution */}
            <div className="card">
              <div className="card-header">
                <span className="card-title">Status Distribution</span>
              </div>
              {statusData.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={statusData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      label={({ name, value }) => `${name}: ${value}`}
                    >
                      <Cell fill="#10b981" />
                      <Cell fill="#ef4444" />
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '8px',
                        color: 'var(--text-primary)',
                      }}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="empty-state">
                  <span className="empty-icon">📉</span>
                  <p>No status data yet.</p>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Logs Tab */}
      {activeTab === 'logs' && (
        <div className="card">
          <div className="card-header">
            <span className="card-title">
              Live Logs
              {connected && <span className="live-dot" style={{ marginLeft: '8px' }} />}
            </span>
            <span className="text-xs text-tertiary">{logs.length} entries</span>
          </div>
          {logs.length > 0 ? (
            <div className="logs-container">
              {logs.map((log, i) => (
                <div key={log._id || i} className="log-entry fade-in">
                  <span className="log-time">{formatTime(log.timestamp)}</span>
                  <span className={`log-level ${log.level}`}>{log.level}</span>
                  <span className="log-message">{log.message}</span>
                  <span className="log-meta">{log.model}</span>
                  <span className="log-meta">
                    {log.latency_ms ? `${Math.round(log.latency_ms)}ms` : '-'}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <span className="empty-icon">📜</span>
              <p>No logs yet. Execute some prompts to see logs here.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
