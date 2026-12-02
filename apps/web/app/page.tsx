'use client';

import { useEffect, useState } from 'react';
import { api, setToken, clearToken, getToken } from '@/lib/api';
import {
  Activity,
  BarChart3,
  Clock,
  DollarSign,
  LogOut,
  Search,
  ShieldCheck,
} from 'lucide-react';

export default function Home() {
  const [token, setTokenState] = useState<string | null>(null);
  const [email, setEmail] = useState('admin@traceforge.dev');
  const [password, setPassword] = useState('TraceForge2026!');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [stats, setStats] = useState<any>(null);
  const [traces, setTraces] = useState<any[]>([]);
  const [runs, setRuns] = useState<any[]>([]);
  const [tab, setTab] = useState<'overview' | 'traces' | 'evals'>('overview');

  useEffect(() => {
    const t = getToken();
    if (t) {
      setTokenState(t);
      loadData();
    }
  }, []);

  async function loadData() {
    try {
      const [s, t, r] = await Promise.all([
        api.overview(),
        api.traces({ limit: 30 }),
        api.runs(),
      ]);
      setStats(s);
      setTraces(t.items);
      setRuns(r);
    } catch (e: any) {
      console.error(e);
      if (e.message?.includes('401') || e.message?.includes('Unauthorized')) {
        clearToken();
        setTokenState(null);
      }
    }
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
  }

  if (!token) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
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
              <label className="mb-1 block text-xs font-medium text-slate-400">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-teal-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-teal-500"
              />
            </div>
            {error && (
              <p className="text-sm text-red-400">{error}</p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-teal-600 py-2.5 text-sm font-medium text-white transition hover:bg-teal-500 disabled:opacity-50"
            >
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-500">
            Demo: admin@traceforge.dev / TraceForge2026!
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b border-slate-800 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-500/20 text-teal-400">
              <Activity size={18} />
            </div>
            <div>
              <h1 className="text-lg font-semibold">TraceForge</h1>
              <p className="text-xs text-slate-500">LLM Observability</p>
            </div>
          </div>

          <nav className="flex items-center gap-1">
            {(['overview', 'traces', 'evals'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`rounded-lg px-3 py-1.5 text-sm capitalize transition ${
                  tab === t
                    ? 'bg-slate-800 text-teal-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t}
              </button>
            ))}
            <button
              onClick={logout}
              className="ml-4 flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-slate-400 hover:text-slate-200"
            >
              <LogOut size={14} />
              Logout
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">
        {tab === 'overview' && stats && (
          <div className="space-y-8">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                icon={<BarChart3 size={18} />}
                label="Total Traces"
                value={stats.totalTraces.toLocaleString()}
              />
              <StatCard
                icon={<Clock size={18} />}
                label="p50 / p95 Latency"
                value={`${stats.p50LatencyMs}ms / ${stats.p95LatencyMs}ms`}
              />
              <StatCard
                icon={<DollarSign size={18} />}
                label="Total Cost"
                value={`$${stats.totalCostUsd.toFixed(4)}`}
              />
              <StatCard
                icon={<ShieldCheck size={18} />}
                label="Success Rate"
                value={`${stats.successRate}%`}
              />
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-5">
                <h2 className="mb-4 text-sm font-medium text-slate-300">
                  Cost by Model
                </h2>
                <div className="space-y-3">
                  {Object.entries(stats.byModel || {}).map(
                    ([model, data]: [string, any]) => (
                      <div key={model} className="flex items-center justify-between text-sm">
                        <span className="text-slate-400">{model}</span>
                        <span className="font-mono text-slate-200">
                          ${data.cost.toFixed(4)} · {data.count} calls · avg{' '}
                          {data.avgLatency}ms
                        </span>
                      </div>
                    ),
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-5">
                <h2 className="mb-4 text-sm font-medium text-slate-300">
                  By Provider
                </h2>
                <div className="space-y-3">
                  {Object.entries(stats.byProvider || {}).map(
                    ([provider, data]: [string, any]) => (
                      <div key={provider} className="flex items-center justify-between text-sm">
                        <span className="capitalize text-slate-400">{provider}</span>
                        <span className="font-mono text-slate-200">
                          ${data.cost.toFixed(4)} · {data.count} calls
                        </span>
                      </div>
                    ),
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'traces' && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <Search size={16} />
              <span>Latest {traces.length} traces</span>
            </div>
            <div className="overflow-hidden rounded-xl border border-slate-800">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-900 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Model</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Latency</th>
                    <th className="px-4 py-3">Tokens</th>
                    <th className="px-4 py-3">Cost</th>
                    <th className="px-4 py-3">Tags</th>
                    <th className="px-4 py-3">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {traces.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-900/50">
                      <td className="px-4 py-3 font-mono text-xs text-teal-300">
                        {t.model}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-xs ${
                            t.status === 'success'
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : 'bg-red-500/15 text-red-400'
                          }`}
                        >
                          {t.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-300">
                        {t.latencyMs}ms
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-400">
                        {t.totalTokens}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-400">
                        ${t.costUsd.toFixed(5)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {(t.tags || []).map((tag: string) => (
                            <span
                              key={tag}
                              className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {new Date(t.createdAt).toLocaleString()}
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
            <h2 className="text-lg font-medium">Evaluation Runs</h2>
            {runs.length === 0 ? (
              <p className="text-sm text-slate-500">
                No evaluation runs yet. Create a dataset and run via the API or
                Swagger.
              </p>
            ) : (
              <div className="grid gap-4">
                {runs.map((run) => (
                  <div
                    key={run.id}
                    className="rounded-xl border border-slate-800 bg-slate-900/50 p-5"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-medium text-slate-200">{run.name}</h3>
                        <p className="mt-1 text-xs text-slate-500">
                          Dataset: {run.dataset?.name} · Status:{' '}
                          <span className="text-teal-400">{run.status}</span>
                        </p>
                      </div>
                      {run.results && (
                        <div className="text-right text-xs text-slate-400">
                          <div>
                            Faithfulness:{' '}
                            <span className="font-mono text-slate-200">
                              {run.results.avgFaithfulness}
                            </span>
                          </div>
                          <div>
                            Relevance:{' '}
                            <span className="font-mono text-slate-200">
                              {run.results.avgAnswerRelevance}
                            </span>
                          </div>
                          <div>
                            Hallucination:{' '}
                            <span className="font-mono text-slate-200">
                              {run.results.avgHallucinationScore}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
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
  value: string;
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-5">
      <div className="mb-3 flex items-center gap-2 text-slate-400">
        {icon}
        <span className="text-xs font-medium uppercase tracking-wide">
          {label}
        </span>
      </div>
      <p className="text-2xl font-semibold tracking-tight text-slate-100">
        {value}
      </p>
    </div>
  );
}
