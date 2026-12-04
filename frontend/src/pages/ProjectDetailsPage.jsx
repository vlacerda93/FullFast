import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  GitBranch,
  History,
  KeyRound,
  Play,
  RefreshCw,
  RotateCcw,
  Settings,
  Terminal,
  Trash2,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import StatusBadge from '../components/StatusBadge';
import { applicationService } from '../services/api';

const IN_PROGRESS = ['Em fila', 'Buildando', 'Publicando'];

const DEPLOY_STEPS = [
  '1. Pipeline disparada',
  '2. Build e Testes no GitHub',
  '3. Imagem publicada no GHCR',
  '4. Publicação via SSH na VPS local',
  '5. Aplicação Online',
];

export default function ProjectDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [app, setApp] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  const [newKey, setNewKey] = useState('');
  const [newVal, setNewVal] = useState('');
  const [editingEnvId, setEditingEnvId] = useState(null);
  const [editingEnvVal, setEditingEnvVal] = useState('');

  const [logs, setLogs] = useState('');
  const [logLines, setLogLines] = useState(100);
  const [copiedLogs, setCopiedLogs] = useState(false);

  const [editBranch, setEditBranch] = useState('');
  const [editPort, setEditPort] = useState('');

  const loadApp = async () => {
    const data = await applicationService.getById(id);
    setApp(data);
    setEditBranch(data.branch);
    setEditPort(String(data.internalPort));
    setLoading(false);
  };

  useEffect(() => {
    loadApp();
  }, [id]);

  useEffect(() => {
    if (!app || !IN_PROGRESS.includes(app.status)) return;
    const timer = setInterval(loadApp, 2500);
    return () => clearInterval(timer);
  }, [app]);

  const fetchLogs = async (linesCount = logLines) => {
    const output = await applicationService.getLogs(id, linesCount);
    setLogs(output);
  };

  useEffect(() => {
    if (activeTab === 'logs') fetchLogs();
  }, [activeTab]);

  const handleDeploy = async () => {
    await applicationService.triggerDeploy(id);
    await loadApp();
    setActiveTab('overview');
  };

  const handleAddEnv = async (e) => {
    e.preventDefault();
    if (!newKey.trim() || !newVal.trim()) return;
    await applicationService.addEnv(id, newKey.trim(), newVal.trim());
    setNewKey('');
    setNewVal('');
    await loadApp();
  };

  const handleSaveEnvEdit = async (envId) => {
    if (!editingEnvVal.trim()) return;
    await applicationService.updateEnv(id, envId, editingEnvVal.trim());
    setEditingEnvId(null);
    setEditingEnvVal('');
    await loadApp();
  };

  const handleDeleteEnv = async (envId) => {
    await applicationService.removeEnv(id, envId);
    await loadApp();
  };

  const handleRollback = async (deploy) => {
    const ok = window.confirm(`Deseja restaurar o container para a imagem ${deploy.imageTag}?`);
    if (!ok) return;
    await applicationService.rollback(id, deploy.id);
    await loadApp();
    setActiveTab('overview');
  };

  const handleCopyLogs = () => {
    navigator.clipboard.writeText(logs);
    setCopiedLogs(true);
    setTimeout(() => setCopiedLogs(false), 2000);
  };

  const handleUpdateConfig = async (e) => {
    e.preventDefault();
    await applicationService.update(id, {
      branch: editBranch.trim(),
      internalPort: Number(editPort),
    });
    await loadApp();
    alert('Configurações atualizadas.');
  };

  const handleDeleteProject = async () => {
    const ok = window.confirm(
      `Tem certeza que deseja excluir "${app.name}"? O container e o arquivo .env na VPS serão removidos.`
    );
    if (!ok) return;
    await applicationService.remove(id);
    navigate('/');
  };

  if (loading || !app) {
    return (
      <div className="min-h-screen bg-[#FAFAFA]">
        <Navbar />
        <div className="mx-auto max-w-6xl px-4 pt-16 text-center text-sm text-gray-500">
          Carregando detalhes do projeto...
        </div>
      </div>
    );
  }

  const isRunning = IN_PROGRESS.includes(app.status);
  const appUrl = `http://localhost:${app.externalPort}`;

  const tabs = [
    { id: 'overview', label: 'Visão Geral', icon: CheckCircle2 },
    { id: 'env', label: 'Variáveis de Ambiente', icon: KeyRound },
    { id: 'history', label: 'Histórico e Rollback', icon: History },
    { id: 'logs', label: 'Logs do Container', icon: Terminal },
    { id: 'settings', label: 'Configurações', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#FAFAFA] pb-16">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 pt-8">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 transition hover:text-gray-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar para Projetos
        </Link>

        <div className="mt-4 flex flex-col justify-between gap-4 rounded-3xl border border-gray-200/90 bg-white p-6 shadow-2xs sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-extrabold text-gray-900">{app.name}</h1>
              <StatusBadge status={app.status} />
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-gray-500">
              <span className="font-mono">
                {app.repoOwner}/{app.repoName}
              </span>
              <span className="inline-flex items-center gap-1 rounded bg-gray-100 px-2 py-0.5 font-mono text-gray-700">
                <GitBranch className="h-3 w-3" />
                {app.branch}
              </span>
              {app.status === 'Online' ? (
                <a
                  href={appUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-mono font-semibold text-blue-600 hover:underline"
                >
                  {appUrl}
                  <ExternalLink className="h-3 w-3" />
                </a>
              ) : (
                <span className="font-mono text-gray-400">{appUrl}</span>
              )}
            </div>
          </div>

          <button
            onClick={handleDeploy}
            disabled={isRunning}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-gray-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:opacity-45"
          >
            <Play className="h-4 w-4" />
            {isRunning ? 'Deploy em andamento...' : 'Fazer Deploy'}
          </button>
        </div>

        <div className="mt-6 flex gap-2 overflow-x-auto border-b border-gray-200 pb-px">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-semibold whitespace-nowrap transition ${
                  active
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="mt-6">
          {activeTab === 'overview' && (
            <div className="rounded-3xl border border-gray-200/90 bg-white p-6 shadow-2xs sm:p-8">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-gray-900">Progresso do Deploy Atual</h2>
                {app.lastDeployTag && (
                  <span className="rounded-full bg-blue-50 px-3 py-1 font-mono text-xs font-semibold text-blue-600">
                    Tag: {app.lastDeployTag}
                  </span>
                )}
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-5">
                {DEPLOY_STEPS.map((label, index) => {
                  const stepNum = index + 1;
                  const completed = app.currentStep >= stepNum;
                  const current = isRunning && app.currentStep === stepNum;

                  return (
                    <div
                      key={label}
                      className={`rounded-2xl border p-4 transition ${
                        completed
                          ? 'border-blue-200 bg-blue-50/50 text-gray-900'
                          : 'border-gray-100 bg-gray-50/50 text-gray-400'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase">Etapa {stepNum}</span>
                        {completed && (
                          <CheckCircle2
                            className={`h-4 w-4 ${
                              current ? 'animate-spin text-blue-600' : 'text-emerald-600'
                            }`}
                          />
                        )}
                      </div>
                      <p className="mt-2 text-xs font-semibold leading-snug">{label}</p>
                    </div>
                  );
                })}
              </div>

              <div className="mt-8 grid gap-4 border-t border-gray-100 pt-6 text-xs sm:grid-cols-3">
                <div>
                  <span className="text-gray-400">Container / Slug na VPS</span>
                  <p className="mt-1 font-mono font-semibold text-gray-800">{app.slug}</p>
                </div>
                <div>
                  <span className="text-gray-400">Mapeamento de Portas</span>
                  <p className="mt-1 font-mono font-semibold text-gray-800">
                    {app.externalPort} (externa) → {app.internalPort} (interna)
                  </p>
                </div>
                <div>
                  <span className="text-gray-400">Workflow GitHub Actions</span>
                  <p className="mt-1 font-mono font-semibold text-gray-800">{app.workflowFile}</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'env' && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                Alterações nas variáveis de ambiente são criptografadas com AES-256-GCM, mas só
                entram em vigor no container após realizar um novo deploy.
              </div>

              <div className="rounded-3xl border border-gray-200/90 bg-white p-6 shadow-2xs">
                <form onSubmit={handleAddEnv} className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    placeholder="NOVA_CHAVE"
                    value={newKey}
                    onChange={(e) => setNewKey(e.target.value.toUpperCase())}
                    className="rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-2 font-mono text-xs outline-none focus:border-blue-600 focus:bg-white sm:w-1/3"
                  />
                  <input
                    type="text"
                    placeholder="Valor secreto"
                    value={newVal}
                    onChange={(e) => setNewVal(e.target.value)}
                    className="rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-2 font-mono text-xs outline-none focus:border-blue-600 focus:bg-white sm:w-1/2"
                  />
                  <button
                    type="submit"
                    className="rounded-full bg-gray-900 px-5 py-2 text-xs font-semibold text-white transition hover:bg-gray-800"
                  >
                    Salvar Variável
                  </button>
                </form>

                <div className="mt-6 divide-y divide-gray-100 border-t border-gray-100">
                  {app.envVariables.length === 0 ? (
                    <p className="py-6 text-center text-xs text-gray-400">
                      Nenhuma variável cadastrada para esta aplicação.
                    </p>
                  ) : (
                    app.envVariables.map((env) => (
                      <div
                        key={env.id}
                        className="flex flex-col justify-between gap-2 py-3.5 sm:flex-row sm:items-center"
                      >
                        <div className="flex items-center gap-4">
                          <span className="font-mono text-xs font-bold text-gray-800">{env.key}</span>
                          {editingEnvId === env.id ? (
                            <input
                              type="text"
                              placeholder="Novo valor"
                              value={editingEnvVal}
                              onChange={(e) => setEditingEnvVal(e.target.value)}
                              className="rounded-lg border border-blue-400 px-2.5 py-1 font-mono text-xs outline-none"
                            />
                          ) : (
                            <span className="font-mono text-xs tracking-widest text-gray-400">
                              ••••••••••••
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          {editingEnvId === env.id ? (
                            <>
                              <button
                                onClick={() => handleSaveEnvEdit(env.id)}
                                className="rounded-full bg-blue-600 px-3 py-1 text-xs font-semibold text-white"
                              >
                                Confirmar
                              </button>
                              <button
                                onClick={() => setEditingEnvId(null)}
                                className="rounded-full border border-gray-200 px-3 py-1 text-xs text-gray-600"
                              >
                                Cancelar
                              </button>
                            </>
                          ) : (
                            <button
                              onClick={() => {
                                setEditingEnvId(env.id);
                                setEditingEnvVal('');
                              }}
                              className="rounded-full border border-gray-200 px-3 py-1 text-xs font-medium text-gray-600 hover:bg-gray-100"
                            >
                              Editar Valor
                            </button>
                          )}
                          <button
                            onClick={() => handleDeleteEnv(env.id)}
                            className="rounded-full p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'history' && (
            <div className="overflow-hidden rounded-3xl border border-gray-200/90 bg-white shadow-2xs">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-gray-100 bg-gray-50/70 font-semibold text-gray-500 uppercase">
                  <tr>
                    <th className="px-6 py-4">Imagem / Tag GHCR</th>
                    <th className="px-6 py-4">Início</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Disparado por</th>
                    <th className="px-6 py-4 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {app.deployments.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-8 text-center text-gray-400">
                        Nenhum deploy realizado até o momento.
                      </td>
                    </tr>
                  ) : (
                    app.deployments.map((dep, idx) => {
                      const isActive = idx === 0 && dep.status === 'Online';
                      return (
                        <tr key={dep.id}>
                          <td className="px-6 py-4 font-mono font-semibold text-gray-900">
                            {dep.imageTag}
                            {dep.isRollback && (
                              <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-sans text-amber-800">
                                Rollback
                              </span>
                            )}
                            {isActive && (
                              <span className="ml-2 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-sans text-emerald-800">
                                Ativa
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-gray-500">{dep.startedAt}</td>
                          <td className="px-6 py-4">
                            <StatusBadge
                              status={dep.status === 'Concluído' ? 'Online' : dep.status}
                            />
                          </td>
                          <td className="px-6 py-4 text-gray-600">{dep.triggeredBy}</td>
                          <td className="px-6 py-4 text-right">
                            {!isActive && dep.status !== 'Erro' && (
                              <button
                                onClick={() => handleRollback(dep)}
                                className="inline-flex items-center gap-1.5 rounded-full border border-gray-300 bg-white px-3.5 py-1.5 font-semibold text-gray-800 transition hover:bg-gray-100"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                Restaurar Versão
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'logs' && (
            <div className="rounded-3xl border border-gray-200/90 bg-white p-6 shadow-2xs">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-gray-700">Linhas:</span>
                  <select
                    value={logLines}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setLogLines(val);
                      fetchLogs(val);
                    }}
                    className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-semibold outline-none"
                  >
                    <option value={100}>Últimas 100</option>
                    <option value={200}>Últimas 200</option>
                    <option value={500}>Últimas 500</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => fetchLogs(logLines)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 px-3.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-100"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Atualizar Logs
                  </button>
                  <button
                    onClick={handleCopyLogs}
                    className="inline-flex items-center gap-1.5 rounded-full bg-gray-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-gray-800"
                  >
                    {copiedLogs ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedLogs ? 'Copiado!' : 'Copiar Logs'}
                  </button>
                </div>
              </div>

              <pre className="max-h-96 overflow-auto rounded-2xl bg-gray-950 p-5 font-mono text-xs leading-relaxed text-emerald-400">
                {logs || 'Carregando saída do container...'}
              </pre>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="space-y-6">
              <form
                onSubmit={handleUpdateConfig}
                className="rounded-3xl border border-gray-200/90 bg-white p-6 shadow-2xs"
              >
                <h3 className="text-base font-bold text-gray-900">Parâmetros da Aplicação</h3>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-700">
                      Branch monitorada
                    </label>
                    <input
                      type="text"
                      value={editBranch}
                      onChange={(e) => setEditBranch(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 px-3.5 py-2 font-mono text-sm outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-700">
                      Porta Interna do Container
                    </label>
                    <input
                      type="number"
                      value={editPort}
                      onChange={(e) => setEditPort(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 px-3.5 py-2 font-mono text-sm outline-none focus:border-blue-600"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="mt-4 rounded-full bg-gray-900 px-5 py-2 text-xs font-semibold text-white hover:bg-gray-800"
                >
                  Salvar Alterações
                </button>
              </form>

              <div className="rounded-3xl border border-red-200 bg-red-50/50 p-6">
                <h3 className="text-base font-bold text-red-900">Zona de Perigo</h3>
                <p className="mt-1 text-xs text-red-700">
                  Excluir o projeto encerrará o container em execução e removerá o arquivo .env na
                  VPS simulada.
                </p>
                <button
                  onClick={handleDeleteProject}
                  className="mt-4 inline-flex items-center gap-2 rounded-full bg-red-600 px-5 py-2 text-xs font-semibold text-white hover:bg-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Excluir Projeto
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}