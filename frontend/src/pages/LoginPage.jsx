import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, Lock, Mail, Server, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { authService } from '../services/api';

function GithubMark({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"
      />
    </svg>
  );
}

export default function LoginPage() {
  const { isAuthenticated, login, register } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('carlos@terabitssoftware.com.br');
  const [password, setPassword] = useState('123456');
  const [error, setError] = useState(() => searchParams.get('error') || '');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    const urlError = searchParams.get('error');
    if (urlError) {
      setError(urlError);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const handleGithubLogin = () => {
    setError('');
    window.location.href = authService.getGithubLoginUrl();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'register') {
        await register(name.trim(), email, password);
      } else {
        await login(email, password);
      }
      navigate('/');
    } catch (err) {
      const apiMessage = err.response?.data?.message;
      const formatted = Array.isArray(apiMessage) ? apiMessage.join(' ') : apiMessage;
      setError(formatted || err.message || 'Credenciais inválidas.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-gray-900">
      <header className="mx-auto max-w-6xl px-4 pt-6">
        <div className="flex items-center justify-between rounded-full border border-gray-200/80 bg-white px-6 py-3 shadow-sm">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-900 text-sm font-extrabold text-white">
              T
            </span>
            <span className="text-sm font-extrabold tracking-wider text-gray-900">
              TERABITS
            </span>
          </div>

          <div className="hidden items-center gap-6 text-xs font-medium text-gray-500 md:flex">
            <span>Automação DevOps</span>
            <span>GitHub Actions + GHCR</span>
            <span>VPS Simulada</span>
          </div>

          <a
            href="#login-card"
            className="inline-flex items-center gap-1.5 rounded-full bg-gray-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-gray-800"
          >
            Acesso Equipe
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 lg:grid-cols-12 lg:py-20">
        <div className="space-y-6 lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-[11px] font-semibold tracking-widest text-gray-600 uppercase shadow-2xs">
            <span className="h-2 w-2 rounded-full bg-emerald-600" />
            SOLUÇÕES EM TECNOLOGIA & DEVOPS
          </div>

          <h1 className="text-4xl leading-tight font-extrabold tracking-tight text-gray-900 sm:text-5xl lg:text-6xl">
            Do código ao ar{' '}
            <span className="text-blue-600">em minutos</span> sem tocar no terminal.
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-gray-500 sm:text-lg">
            Plataforma interna da Terabits Software para automação de builds via GitHub Actions,
            gestão de segredos criptografados e publicação imediata em containers Docker.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-xs font-medium text-gray-700">
              <ShieldCheck className="h-4 w-4 text-emerald-700" />
              Segredos AES-256-GCM
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-xs font-medium text-gray-700">
              <Server className="h-4 w-4 text-emerald-700" />
              Deploy & Rollback em 1 clique
            </span>
          </div>
        </div>

        <div id="login-card" className="lg:col-span-5">
          <div className="rounded-3xl border border-gray-200/90 bg-white p-8 shadow-sm">
            <div className="mb-6">
              <h2 className="text-xl font-bold text-gray-900">
                {mode === 'register' ? 'Criar Conta na Plataforma' : 'Entrar na Plataforma'}
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Acesso restrito aos desenvolvedores autorizados da Terabits.
              </p>
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={handleGithubLogin}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2.5 rounded-full bg-[#24292F] py-3 text-sm font-semibold text-white transition hover:bg-[#1B1F23] disabled:opacity-60"
            >
              <GithubMark className="h-4 w-4" />
              Entrar com GitHub
            </button>

            <div className="my-5 flex items-center gap-3">
              <span className="h-px flex-1 bg-gray-200" />
              <span className="text-[11px] font-medium text-gray-400 uppercase">
                ou via e-mail corporativo
              </span>
              <span className="h-px flex-1 bg-gray-200" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                    Nome completo
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-gray-400" />
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Seu nome"
                      className="w-full rounded-xl border border-gray-200 bg-gray-50/50 py-2.5 pr-4 pl-10 text-sm text-gray-900 transition outline-none focus:border-blue-600 focus:bg-white"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                  E-mail corporativo
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-gray-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="voce@terabitssoftware.com.br"
                    className="w-full rounded-xl border border-gray-200 bg-gray-50/50 py-2.5 pr-4 pl-10 text-sm text-gray-900 transition outline-none focus:border-blue-600 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                  Senha
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-gray-400" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-gray-200 bg-gray-50/50 py-2.5 pr-4 pl-10 text-sm text-gray-900 transition outline-none focus:border-blue-600 focus:bg-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-full border border-gray-900 bg-white py-3 text-sm font-semibold text-gray-900 transition hover:bg-gray-900 hover:text-white disabled:opacity-60"
              >
                {loading
                  ? 'Autenticando...'
                  : mode === 'register'
                    ? 'Criar Conta e Entrar'
                    : 'Entrar no Painel'}
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-5 text-center text-xs text-gray-500">
              {mode === 'login' ? (
                <>
                  Primeiro acesso sem GitHub?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register');
                      setError('');
                    }}
                    className="font-semibold text-gray-900 hover:underline"
                  >
                    Criar conta
                  </button>
                </>
              ) : (
                <>
                  Já possui conta?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError('');
                    }}
                    className="font-semibold text-gray-900 hover:underline"
                  >
                    Fazer login
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}