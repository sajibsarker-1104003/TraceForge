'use client';

import { useEffect, useMemo, useState } from 'react';
import { api, setToken, clearToken, getToken } from '@/lib/api';
import {
  Activity,
  BarChart3,
  Clock,
  DollarSign,
  Key,
  LogOut,
  Search,
  ShieldCheck,
  X,
  Copy,
  Plus,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

type Tab = 'overview' | 'traces' | 'evals' | 'keys';

const COLORS = ['#14b8a6', '#38bdf8', '#a78bfa', '#f472b6', '#fbbf24', '#34d399'];

export default function Home() {
  const [token, setTokenState] = useState<string | null>(null);
  const [email, setEmail] = useState('admin@traceforge.dev');
  const [password, setPassword] = useState('TraceForge2026!');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [stats, setStats] = useState<any>(null);
  const [traces, setTraces] = useState<any[]>([]);
  const [traceTotal, setTraceTotal] = useState(0);
  const [runs, setRuns] = useState<any[]>([]);
  const [apiKeys, setApiKeys] = useState<any[]>([]);
  const [tab, setTab] = useState<Tab>('overview');
  const [selectedTrace, setSelectedTrace] = useState<any>(null);
  const [selectedRun, setSelectedRun] = useState<any>(null);
  const [newKeyName, setNewKeyName] = useState('');
  const [createdKey, setCreatedKey] = useState<string | null>(null);

  // filters
  const [q, setQ] = useState('');
  const [model, setModel] = useState('');
  const [provider, setProvider] = useState('');
  const [status, setStatus] = useState('');
  const [minLatency, setMinLatency] = useState('');
  const [maxLatency, setMaxLatency] = useState('');

  useEffect(() => {
    const t = getToken();
    if (t) {
      setTokenState(t);
      loadData();
    }
  }, []);

  async function loadData() {
    try {
      const [s, t, r, keys] = await Promise.all([
        api.overview(),
        api.traces({ limit: 50 }),
        api.runs(),
        api.listApiKeys().catch(() => []),
      ]);
      setStats(s);
      setTraces(t.items);
      setTraceTotal(t.total);
      setRuns(r);
      setApiKeys(keys);
    } catch (e: any) {
      console.error(e);
      if (String(e.message).includes('401') || String(e.message).includes('Unauthorized')) {
        clearToken();
        setTokenState(null);
      }
    }
  }

  async function loadTraces(extra: Record<string, string | number> = {}) {
    const res = await api.traces({
      limit: 50,
      q,
      model,
      provider,
      status,
      minLatency,
      maxLatency,
      ...extra,
    });
    setTraces(res.items);
    setTraceTotal(res.total);
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.login(email, password);
      setToken(res.accessToken);
      setTokenState(res.accessToken);
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    clearToken();
    setTokenState(null);
    setStats(null);
    setTraces([]);
    setRuns([]);
    setApiKeys([]);
  }

  async function openTrace(id: string) {
    try {
      const t = await api.trace(id);
      setSelectedTrace(t);
    } catch (e: any) {
      alert(e.message);
    }
  }

  async function openRun(id: string) {
    try {
      const r = await api.run(id);
      setSelectedRun(r);
    } catch (e: any) {
      alert(e.message);
    }
  }

  async function createKey() {
    if (!newKeyName.trim()) return;
    try {
      const k = await api.createApiKey(newKeyName.trim());
      setCreatedKey(k.key);
      setNewKeyName('');
      const keys = await api.listApiKeys();
      setApiKeys(keys);
    } catch (e: any) {
      alert(e.message);
    }
  }

  async function revokeKey(id: string) {
    if (!confirm('Revoke this API key?')) return;
    try {
      await api.revokeApiKey(id);
      const keys = await api.listApiKeys();
      setApiKeys(keys);
    } catch (e: any) {
      alert(e.message);
    }
  }

  const costChartData = useMemo(() => {
    if (!stats?.byModel) return [];
    return Object.entries(stats.byModel).map(([name, v]: any) => ({
      name,
      cost: Number(v.cost) || 0,
      count: v.count,
    }));
  }, [stats]);

  const latencyChartData = useMemo(() => {
    return stats?.latencyBuckets || [];
  }, [stats]);

  if (!token) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4 bg-slate-950 text-slate-100">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/80 p-8 shadow-2xl">
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-500/20 text-teal-400">
              <Activity size={24} />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">TraceForge</h1>
            <p className="mt-1 text-sm text-slate-400">
              LLM Observability & Evaluation Platform
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-teal-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-teal-500"
              />
            </div>
            {error && <p className="text-sm text-red-400">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-teal-500 py-2.5 text-sm font-semibold text-slate-950 hover:bg-teal-400 disabled:opacity-50"
            >
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500/20 text-teal-400">
              <Activity size={16} />
            </div>
            <span className="font-semibold tracking-tight">TraceForge</span>
          </div>
          <nav className="flex gap-1 text-sm">
            {(
              [
                ['overview', 'Overview'],
                ['traces', 'Traces'],
                ['evals', 'Evaluations'],
                ['keys', 'API Keys'],
              ] as [Tab, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`rounded-lg px-3 py-1.5 ${
                  tab === id
                    ? 'bg-slate-800 text-teal-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>
          <button
            onClick={logout}
            className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm text-slate-400 hover:bg-slate-800 hover:text-slate-200"
          >
            <LogOut size={14} /> Logout
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6">
        {tab === 'overview' && stats && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                icon={<Activity size={18} />}
                label="Total traces"
                value={stats.totalTraces}
              />
              <StatCard
                icon={<Clock size={18} />}
                label="p50 / p95 latency"
                value={`${stats.p50LatencyMs} / ${stats.p95LatencyMs} ms`}
              />
              <StatCard
                icon={<DollarSign size={18} />}
                label="Total cost"
                value={`$${Number(stats.totalCostUsd).toFixed(4)}`}
              />
              <StatCard
                icon={<ShieldCheck size={18} />}
                label="Success rate"
                value={`${stats.successRate}%`}
              />
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-medium text-slate-300">
                  <BarChart3 size={16} /> Cost by model
                </h3>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={costChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                      <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                      <Tooltip
                        contentStyle={{ background: '#0f172a', border: '1px solid #1e293b' }}
                      />
                      <Bar dataKey="cost" fill="#14b8a6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-medium text-slate-300">
                  <Clock size={16} /> Latency distribution
                </h3>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={latencyChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                      <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                      <Tooltip
                        contentStyle={{ background: '#0f172a', border: '1px solid #1e293b' }}
                      />
                      <Bar dataKey="count" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
              <h3 className="mb-3 text-sm font-medium text-slate-300">By provider</h3>
              <div className="flex flex-wrap gap-3">
                {Object.entries(stats.byProvider || {}).map(([name, v]: any, i) => (
                  <div
                    key={name}
                    className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm"
                  >
                    <span
                      className="mr-2 inline-block h-2 w-2 rounded-full"
                      style={{ background: COLORS[i % COLORS.length] }}
                    />
                    {name}: {v.count} traces · ${Number(v.cost).toFixed(4)}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'traces' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-end gap-2 rounded-xl border border-slate-800 bg-slate-900/50 p-3">
              <FilterInput label="Search" value={q} onChange={setQ} placeholder="prompt / completion" />
              <FilterInput label="Model" value={model} onChange={setModel} />
              <FilterInput label="Provider" value={provider} onChange={setProvider} />
              <div>
                <label className="mb-1 block text-xs text-slate-500">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-sm"
                >
                  <option value="">All</option>
                  <option value="success">success</option>
                  <option value="error">error</option>
                  <option value="timeout">timeout</option>
                </select>
              </div>
              <FilterInput label="Min latency" value={minLatency} onChange={setMinLatency} placeholder="ms" />
              <FilterInput label="Max latency" value={maxLatency} onChange={setMaxLatency} placeholder="ms" />
              <button
                onClick={() => loadTraces()}
                className="flex items-center gap-1 rounded-lg bg-teal-500/20 px-3 py-1.5 text-sm text-teal-300 hover:bg-teal-500/30"
              >
                <Search size={14} /> Filter
              </button>
            </div>

            <p className="text-xs text-slate-500">{traceTotal} traces</p>

            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-900 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Time</th>
                    <th className="px-3 py-2">Model</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Latency</th>
                    <th className="px-3 py-2">Tokens</th>
                    <th className="px-3 py-2">Cost</th>
                    <th className="px-3 py-2">Tags</th>
                  </tr>
                </thead>
                <tbody>
                  {traces.map((t) => (
                    <tr
                      key={t.id}
                      onClick={() => openTrace(t.id)}
                      className="cursor-pointer border-t border-slate-800 hover:bg-slate-900/80"
                    >
                      <td className="px-3 py-2 text-slate-400">
                        {new Date(t.createdAt).toLocaleString()}
                      </td>
                      <td className="px-3 py-2">
                        <span className="text-slate-200">{t.model}</span>
                        <span className="ml-1 text-xs text-slate-500">{t.provider}</span>
                      </td>
                      <td className="px-3 py-2">
                        <StatusBadge status={t.status} />
                      </td>
                      <td className="px-3 py-2">{t.latencyMs} ms</td>
                      <td className="px-3 py-2">{t.totalTokens}</td>
                      <td className="px-3 py-2">${Number(t.costUsd).toFixed(5)}</td>
                      <td className="px-3 py-2">
                        <div className="flex flex-wrap gap-1">
                          {(t.tags || []).map((tag: string) => (
                            <span
                              key={tag}
                              className="rounded bg-slate-800 px-1.5 py-0.5 text-xs text-slate-400"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'evals' && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Evaluation runs</h2>
            <div className="grid gap-3">
              {runs.map((r) => (
                <button
                  key={r.id}
                  onClick={() => openRun(r.id)}
                  className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-left hover:border-slate-700"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium">{r.name}</div>
                      <div className="text-xs text-slate-500">
                        {r.dataset?.name} · {r.status} · {new Date(r.createdAt).toLocaleString()}
                      </div>
                    </div>
                    {r.results && (
                      <div className="flex gap-3 text-xs">
                        <MetricPill label="Faithfulness" value={r.results.avgFaithfulness} />
                        <MetricPill label="Relevance" value={r.results.avgAnswerRelevance} />
                        <MetricPill label="Hallucination" value={r.results.avgHallucinationScore} invert />
                      </div>
                    )}
                  </div>
                </button>
              ))}
              {!runs.length && (
                <p className="text-sm text-slate-500">No evaluation runs yet. Use the API or seed data.</p>
              )}
            </div>
          </div>
        )}

        {tab === 'keys' && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Key size={18} /> API Keys
            </h2>
            <div className="flex flex-wrap items-end gap-2 rounded-xl border border-slate-800 bg-slate-900/50 p-4">
              <div className="flex-1 min-w-[200px]">
                <label className="mb-1 block text-xs text-slate-500">Key name</label>
                <input
                  value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)}
                  placeholder="production-ingestion"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
                />
              </div>
              <button
                onClick={createKey}
                className="flex items-center gap-1 rounded-lg bg-teal-500 px-3 py-2 text-sm font-medium text-slate-950 hover:bg-teal-400"
              >
                <Plus size={14} /> Create
              </button>
            </div>
            {createdKey && (
              <div className="rounded-lg border border-teal-800 bg-teal-950/40 p-3 text-sm">
                <div className="mb-1 text-teal-300">New key (copy now — shown once in full):</div>
                <div className="flex items-center gap-2 font-mono text-xs break-all">
                  {createdKey}
                  <button
                    onClick={() => navigator.clipboard.writeText(createdKey)}
                    className="rounded bg-slate-800 p-1 text-slate-300"
                  >
                    <Copy size={12} />
                  </button>
                </div>
              </div>
            )}
            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-900 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Name</th>
                    <th className="px-3 py-2">Key</th>
                    <th className="px-3 py-2">Last used</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2"></th>
                  </tr>
                </thead>
                <tbody>
                  {apiKeys.map((k) => (
                    <tr key={k.id} className="border-t border-slate-800">
                      <td className="px-3 py-2">{k.name}</td>
                      <td className="px-3 py-2 font-mono text-xs text-slate-400">
                        {k.key?.slice(0, 12)}…{k.key?.slice(-4)}
                      </td>
                      <td className="px-3 py-2 text-slate-400">
                        {k.lastUsed ? new Date(k.lastUsed).toLocaleString() : '—'}
                      </td>
                      <td className="px-3 py-2">
                        {k.revokedAt ? (
                          <span className="text-red-400">revoked</span>
                        ) : (
                          <span className="text-teal-400">active</span>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        {!k.revokedAt && (
                          <button
                            onClick={() => revokeKey(k.id)}
                            className="text-xs text-red-400 hover:underline"
                          >
                            Revoke
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* Trace detail modal */}
      {selectedTrace && (
        <Modal onClose={() => setSelectedTrace(null)} title="Trace detail">
          <div className="space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-2 text-xs text-slate-400">
              <div>Model: <span className="text-slate-200">{selectedTrace.model}</span></div>
              <div>Provider: <span className="text-slate-200">{selectedTrace.provider}</span></div>
              <div>Latency: <span className="text-slate-200">{selectedTrace.latencyMs} ms</span></div>
              <div>Cost: <span className="text-slate-200">${Number(selectedTrace.costUsd).toFixed(6)}</span></div>
              <div>Tokens: <span className="text-slate-200">{selectedTrace.inputTokens} in / {selectedTrace.outputTokens} out</span></div>
              <div>Status: <StatusBadge status={selectedTrace.status} /></div>
            </div>
            <Block title="Prompt" body={selectedTrace.prompt} />
            <Block title="Completion" body={selectedTrace.completion || '—'} />
            {selectedTrace.toolCalls && (
              <Block
                title="Tool calls"
                body={JSON.stringify(selectedTrace.toolCalls, null, 2)}
                mono
              />
            )}
            {selectedTrace.metadata && (
              <Block title="Metadata" body={JSON.stringify(selectedTrace.metadata, null, 2)} mono />
            )}
          </div>
        </Modal>
      )}

      {/* Eval run detail modal */}
      {selectedRun && (
        <Modal onClose={() => setSelectedRun(null)} title={`Run: ${selectedRun.name}`}>
          <div className="space-y-3 text-sm">
            {selectedRun.results && (
              <div className="flex flex-wrap gap-2">
                <MetricPill label="Faithfulness" value={selectedRun.results.avgFaithfulness} />
                <MetricPill label="Relevance" value={selectedRun.results.avgAnswerRelevance} />
                <MetricPill label="Hallucination" value={selectedRun.results.avgHallucinationScore} invert />
                {selectedRun.results.judge && (
                  <span className="rounded bg-slate-800 px-2 py-1 text-xs text-slate-400">
                    judge: {selectedRun.results.judge}
                  </span>
                )}
              </div>
            )}
            <div className="max-h-80 space-y-2 overflow-y-auto">
              {(selectedRun.itemResults || []).map((item: any) => (
                <div key={item.id} className="rounded-lg border border-slate-800 p-2">
                  <div className="text-xs text-slate-400">{item.question?.slice(0, 120)}</div>
                  <div className="mt-1 flex gap-2 text-xs">
                    <span>F: {item.metrics?.faithfulness}</span>
                    <span>R: {item.metrics?.answerRelevance}</span>
                    <span>H: {item.metrics?.hallucinationScore}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
      <div className="mb-2 flex items-center gap-2 text-slate-400">
        {icon}
        <span className="text-xs uppercase tracking-wide">{label}</span>
      </div>
      <div className="text-xl font-semibold tabular-nums">{value}</div>
    </div>
  );
}

function FilterInput({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="mb-1 block text-xs text-slate-500">{label}</label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-36 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-sm"
      />
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const color =
    status === 'success'
      ? 'text-teal-400'
      : status === 'error'
        ? 'text-red-400'
        : 'text-amber-400';
  return <span className={color}>{status}</span>;
}

function MetricPill({
  label,
  value,
  invert,
}: {
  label: string;
  value: number;
  invert?: boolean;
}) {
  const good = invert ? value < 0.3 : value > 0.7;
  return (
    <span
      className={`rounded px-2 py-1 text-xs ${
        good ? 'bg-teal-500/15 text-teal-300' : 'bg-slate-800 text-slate-300'
      }`}
    >
      {label}: {value ?? '—'}
    </span>
  );
}

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-semibold">{title}</h3>
          <button onClick={onClose} className="rounded p-1 text-slate-400 hover:bg-slate-800">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Block({
  title,
  body,
  mono,
}: {
  title: string;
  body: string;
  mono?: boolean;
}) {
  return (
    <div>
      <div className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500">{title}</div>
      <pre
        className={`max-h-48 overflow-auto rounded-lg border border-slate-800 bg-slate-950 p-2 text-xs text-slate-300 whitespace-pre-wrap ${
          mono ? 'font-mono' : ''
        }`}
      >
        {body}
      </pre>
    </div>
  );
}
