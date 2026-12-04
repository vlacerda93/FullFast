import axios from 'axios';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3001',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('terabits_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !USE_MOCK) {
      localStorage.removeItem('terabits_token');
      localStorage.removeItem('terabits_user');
      const path = window.location.pathname;
      if (path !== '/login' && !path.startsWith('/auth/')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// --- ADAPTADOR DE CONTRATO (Backend Node/NestJS -> Interface React) ---
const STATUS_MAP = {
  NOT_DEPLOYED: 'Não publicado',
  QUEUED: 'Em fila',
  BUILDING: 'Buildando',
  DEPLOYING: 'Publicando',
  ONLINE: 'Online',
  COMPLETED: 'Concluído',
  FAILED: 'Erro',
};

const STEP_MAP = {
  NOT_DEPLOYED: 0,
  QUEUED: 1,
  BUILDING: 2,
  DEPLOYING: 4,
  ONLINE: 5,
  COMPLETED: 5,
  FAILED: 0,
};

function formatDateTime(value) {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleString('pt-BR').slice(0, 16);
}

function normalizeDeployment(dep) {
  return {
    id: dep.id,
    imageTag: dep.imageTag,
    status: STATUS_MAP[dep.status] || dep.status,
    rawStatus: dep.status,
    isRollback: Boolean(dep.isRollback),
    errorMessage: dep.errorMessage || null,
    canRollback: Boolean(dep.canRollback),
    triggeredBy:
      typeof dep.triggeredBy === 'string'
        ? dep.triggeredBy
        : dep.triggeredBy?.name || dep.triggeredBy?.email || 'Equipe Terabits',
    startedAt: formatDateTime(dep.startedAt),
    finishedAt: formatDateTime(dep.finishedAt),
  };
}

function normalizeApp(app, envItems = [], deployments = []) {
  const rawStatus = app.currentStatus || 'NOT_DEPLOYED';
  const lastDeployment = app.lastDeployment || deployments[0] || null;

  return {
    id: app.id,
    name: app.name,
    slug: app.slug,
    repoOwner: app.repoOwner,
    repoName: app.repoName,
    branch: app.branch,
    workflowFile: app.workflowFile,
    internalPort: app.internalPort,
    externalPort: app.externalPort,
    accessUrl: app.accessUrl || `http://localhost:${app.externalPort}`,
    status: STATUS_MAP[rawStatus] || 'Não publicado',
    rawStatus,
    currentStep: STEP_MAP[rawStatus] ?? 0,
    lastDeployTag: lastDeployment?.imageTag || null,
    lastDeployAt: formatDateTime(lastDeployment?.finishedAt || lastDeployment?.startedAt),
    envVariables: envItems.map((item) => ({
      id: item.envKey,
      uuid: item.id,
      key: item.envKey,
      value: item.value,
      updatedAt: formatDateTime(item.updatedAt),
    })),
    deployments: deployments.map(normalizeDeployment),
  };
}

// --- SIMULADOR LOCAL (Ativo apenas quando VITE_USE_MOCK=true) ---
const STORAGE_KEY = 'terabits_mock_apps';

const initialMockApps = [
  {
    id: 1,
    name: 'API Clientes Terabits',
    slug: 'api-clientes-terabits',
    repoOwner: 'terabits',
    repoName: 'api-clientes',
    branch: 'main',
    workflowFile: 'deploy.yml',
    internalPort: 3000,
    externalPort: 4001,
    status: 'Online',
    currentStep: 5,
    lastDeployTag: 'deploy-12',
    lastDeployAt: '2026-11-30 14:20',
    envVariables: [
      { id: 101, key: 'DATABASE_URL' },
      { id: 102, key: 'JWT_SECRET' },
    ],
    deployments: [
      {
        id: 12,
        imageTag: 'deploy-12',
        status: 'Online',
        isRollback: false,
        triggeredBy: 'Carlos Eduardo',
        startedAt: '2026-11-30 14:18',
        finishedAt: '2026-11-30 14:20',
      },
      {
        id: 11,
        imageTag: 'deploy-11',
        status: 'Concluído',
        isRollback: false,
        triggeredBy: 'Carlos Eduardo',
        startedAt: '2026-11-29 18:05',
        finishedAt: '2026-11-29 18:07',
      },
    ],
  },
];

function loadMockApps() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initialMockApps));
    return initialMockApps;
  }
  return JSON.parse(saved);
}

function saveMockApps(apps) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(apps));
}

const delay = (ms = 250) => new Promise((res) => setTimeout(res, ms));

export const authService = {
  async login(email, password) {
    if (USE_MOCK) {
      await delay(300);
      if (!email || !password) throw new Error('Informe e-mail e senha.');
      const user = { id: 1, name: 'Carlos Eduardo', email };
      const token = 'mock-jwt-terabits-2026';
      localStorage.setItem('terabits_token', token);
      localStorage.setItem('terabits_user', JSON.stringify(user));
      return { token, user };
    }
    const { data } = await api.post('/auth/login', { email, password });
    const token = data.accessToken || data.token;
    localStorage.setItem('terabits_token', token);
    localStorage.setItem('terabits_user', JSON.stringify(data.user));
    return { token, accessToken: token, user: data.user };
  },

  async register(name, email, password) {
    if (USE_MOCK) {
      await delay(300);
      const user = { id: 1, name, email, role: 'ADMIN' };
      const token = 'mock-jwt-terabits-2026';
      localStorage.setItem('terabits_token', token);
      localStorage.setItem('terabits_user', JSON.stringify(user));
      return { token, accessToken: token, user };
    }
    const { data } = await api.post('/auth/register', { name, email, password });
    const token = data.accessToken || data.token;
    localStorage.setItem('terabits_token', token);
    localStorage.setItem('terabits_user', JSON.stringify(data.user));
    return { token, accessToken: token, user: data.user };
  },

  getGithubLoginUrl() {
    const baseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3001').replace(/\/+$/, '');
    return `${baseUrl}/auth/github`;
  },

  async loginWithToken(token) {
    if (!token) {
      throw new Error('Token de autenticação do GitHub não recebido.');
    }
    localStorage.setItem('terabits_token', token);
    try {
      const user = await this.me();
      localStorage.setItem('terabits_user', JSON.stringify(user));
      return { token, accessToken: token, user };
    } catch (error) {
      localStorage.removeItem('terabits_token');
      localStorage.removeItem('terabits_user');
      throw error;
    }
  },

  async me() {
    if (USE_MOCK) {
      const saved = localStorage.getItem('terabits_user');
      return saved ? JSON.parse(saved) : null;
    }
    const { data } = await api.get('/auth/me');
    return data;
  },
};

export const applicationService = {
  async getAll() {
    if (USE_MOCK) {
      await delay(200);
      return loadMockApps();
    }
    const { data } = await api.get('/applications');
    return Array.isArray(data) ? data.map((app) => normalizeApp(app)) : [];
  },

  async getById(id) {
    if (USE_MOCK) {
      await delay(150);
      const app = loadMockApps().find((a) => a.id === Number(id));
      if (!app) throw new Error('Projeto não encontrado');
      return app;
    }
    const [appRes, envRes, depRes] = await Promise.all([
      api.get(`/applications/${id}`),
      api.get(`/applications/${id}/env`),
      api.get(`/applications/${id}/deployments`),
    ]);
    return normalizeApp(appRes.data, envRes.data?.items || [], depRes.data || []);
  },

  async create(payload) {
    if (USE_MOCK) {
      await delay(300);
      const apps = loadMockApps();
      const nextId = apps.length ? Math.max(...apps.map((a) => a.id)) + 1 : 1;
      const slug = payload.name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

      const newApp = {
        id: nextId,
        name: payload.name,
        slug,
        repoOwner: payload.repoOwner,
        repoName: payload.repoName,
        branch: payload.branch || 'main',
        workflowFile: payload.workflowFile || 'deploy.yml',
        internalPort: Number(payload.internalPort) || 3000,
        externalPort: 4000 + nextId,
        status: 'Não publicado',
        currentStep: 0,
        lastDeployTag: null,
        lastDeployAt: null,
        envVariables: (payload.envVariables || []).map((v, i) => ({
          id: Date.now() + i,
          key: v.key.toUpperCase(),
        })),
        deployments: [],
      };
      apps.unshift(newApp);
      saveMockApps(apps);
      return newApp;
    }

    const mappedEnvs = (payload.envVariables || [])
      .filter((v) => (v.envKey || v.key)?.trim() && v.value !== undefined)
      .map((v) => ({
        envKey: (v.envKey || v.key).trim().toUpperCase(),
        value: String(v.value),
      }));

    const body = {
      name: payload.name,
      repoOwner: payload.repoOwner,
      repoName: payload.repoName,
      branch: payload.branch || 'main',
      workflowFile: payload.workflowFile || 'deploy.yml',
      internalPort: Number(payload.internalPort) || 3000,
      ...(mappedEnvs.length > 0 ? { envVariables: mappedEnvs } : {}),
    };

    const { data } = await api.post('/applications', body);
    return normalizeApp(data);
  },

  async update(id, payload) {
    if (USE_MOCK) {
      await delay(200);
      const apps = loadMockApps().map((a) =>
        a.id === Number(id) ? { ...a, ...payload } : a
      );
      saveMockApps(apps);
      return apps.find((a) => a.id === Number(id));
    }
    const { data } = await api.patch(`/applications/${id}`, payload);
    return normalizeApp(data);
  },

  async remove(id) {
    if (USE_MOCK) {
      await delay(200);
      saveMockApps(loadMockApps().filter((a) => a.id !== Number(id)));
      return;
    }
    await api.delete(`/applications/${id}`);
  },

  async triggerDeploy(id) {
    if (USE_MOCK) {
      await delay(250);
      const apps = loadMockApps();
      const idx = apps.findIndex((a) => a.id === Number(id));
      if (idx === -1) throw new Error('Projeto não encontrado');

      const deployNum = (apps[idx].deployments[0]?.id || 0) + 1;
      const imageTag = `deploy-${deployNum}`;
      const now = new Date().toLocaleString('pt-BR').slice(0, 16);

      apps[idx].status = 'Em fila';
      apps[idx].currentStep = 1;
      apps[idx].lastDeployTag = imageTag;
      apps[idx].lastDeployAt = now;
      apps[idx].deployments.unshift({
        id: deployNum,
        imageTag,
        status: 'Em andamento',
        isRollback: false,
        triggeredBy: 'Carlos Eduardo',
        startedAt: now,
        finishedAt: null,
      });
      saveMockApps(apps);

      const stages = [
        { delay: 2500, status: 'Buildando', step: 2 },
        { delay: 5500, status: 'Buildando', step: 3 },
        { delay: 8500, status: 'Publicando', step: 4 },
        { delay: 11500, status: 'Online', step: 5 },
      ];

      stages.forEach(({ delay: ms, status, step }) => {
        setTimeout(() => {
          const current = loadMockApps();
          const target = current.find((a) => a.id === Number(id));
          if (!target) return;
          target.status = status;
          target.currentStep = step;
          if (status === 'Online' && target.deployments[0]) {
            target.deployments.forEach((d, i) => {
              if (i > 0 && d.status === 'Online') d.status = 'Concluído';
            });
            target.deployments[0].status = 'Online';
            target.deployments[0].finishedAt = new Date().toLocaleString('pt-BR').slice(0, 16);
          }
          saveMockApps(current);
        }, ms);
      });

      return apps[idx];
    }
    const { data } = await api.post(`/applications/${id}/deployments`);
    return data;
  },

  async addEnv(appId, key, value) {
    if (USE_MOCK) {
      await delay(150);
      const apps = loadMockApps();
      const app = apps.find((a) => a.id === Number(appId));
      app.envVariables.push({ id: Date.now(), key: key.toUpperCase() });
      saveMockApps(apps);
      return app.envVariables;
    }
    const { data } = await api.put(`/applications/${appId}/env`, {
      envKey: key.trim().toUpperCase(),
      value: String(value),
    });
    return data;
  },

  async updateEnv(appId, envKey, value) {
    if (USE_MOCK) {
      await delay(150);
      return;
    }
    await api.put(`/applications/${appId}/env`, {
      envKey: String(envKey).trim().toUpperCase(),
      value: String(value),
    });
  },

  async removeEnv(appId, envKey) {
    if (USE_MOCK) {
      await delay(150);
      const apps = loadMockApps();
      const app = apps.find((a) => a.id === Number(appId));
      app.envVariables = app.envVariables.filter((v) => v.id !== envKey);
      saveMockApps(apps);
      return;
    }
    await api.delete(`/applications/${appId}/env/${encodeURIComponent(envKey)}`);
  },

  async rollback(appId, deployId) {
    if (USE_MOCK) {
      await delay(400);
      const apps = loadMockApps();
      const app = apps.find((a) => a.id === Number(appId));
      const targetDeploy = app.deployments.find((d) => d.id === deployId);
      const nextId = (app.deployments[0]?.id || 0) + 1;
      const now = new Date().toLocaleString('pt-BR').slice(0, 16);

      app.deployments.forEach((d) => {
        if (d.status === 'Online') d.status = 'Concluído';
      });
      app.deployments.unshift({
        id: nextId,
        imageTag: targetDeploy.imageTag,
        status: 'Online',
        isRollback: true,
        triggeredBy: 'Carlos Eduardo',
        startedAt: now,
        finishedAt: now,
      });
      app.status = 'Online';
      app.currentStep = 5;
      app.lastDeployTag = targetDeploy.imageTag;
      app.lastDeployAt = now;
      saveMockApps(apps);
      return app;
    }
    const { data } = await api.post(`/applications/${appId}/deployments/${deployId}/rollback`);
    return data;
  },

  async getLogs(appId, lines = 100) {
    if (USE_MOCK) {
      await delay(200);
      const app = loadMockApps().find((a) => a.id === Number(appId));
      if (!app || app.status === 'Não publicado') {
        return 'Nenhum container ativo encontrado na VPS simulada. Realize o primeiro deploy para visualizar os logs.';
      }
      return [
        `[${new Date().toISOString()}] [INFO] Container ${app.slug} (${app.lastDeployTag}) iniciado na VPS Terabits`,
        `[${new Date().toISOString()}] [INFO] Carregando variáveis de /opt/terabits/apps/${app.slug}/.env (chmod 600)`,
        `[${new Date().toISOString()}] [INFO] Escutando na porta interna ${app.internalPort} -> mapeada em localhost:${app.externalPort}`,
        `[${new Date().toISOString()}] [INFO] Healthcheck OK (200) - Exibindo últimas ${lines} linhas`,
      ].join('\n');
    }
    try {
      const { data } = await api.get(`/applications/${appId}/logs`, {
        params: { tail: lines },
      });
      return data.logs || 'Nenhum log retornado pelo container.';
    } catch (err) {
      return (
        err.response?.data?.message ||
        'Não foi possível obter os logs do container (verifique se a VPS simulada está ativa e o projeto já foi publicado).'
      );
    }
  },
};

export default api;
