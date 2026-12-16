import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, BellRing, CheckCircle2, CircleHelp, LogOut, Plus, Server, Trash2, XCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { startDashboardTour } from '../utils/productTour';
import {
  clearNotifications,
  getBrowserNotificationPermission,
  loadNotifications,
  markAllNotificationsRead,
  requestBrowserNotificationPermission,
  subscribeNotifications,
} from '../utils/deployNotifications';

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState(() => loadNotifications());
  const [permission, setPermission] = useState(() => getBrowserNotificationPermission());
  const notifRef = useRef(null);

  useEffect(() => subscribeNotifications(setNotifications), []);

  useEffect(() => {
    if (!notifOpen) return undefined;
    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [notifOpen]);

  const unreadCount = notifications.filter((item) => !item.read).length;

  const handleToggleNotifications = () => {
    setNotifOpen((prev) => {
      const next = !prev;
      if (next && unreadCount > 0) {
        markAllNotificationsRead();
      }
      return next;
    });
  };

  const handleEnableBrowserAlerts = async () => {
    const result = await requestBrowserNotificationPermission();
    setPermission(result);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleStartTour = () => {
    if (location.pathname === '/') {
      startDashboardTour({ force: true });
    } else {
      navigate('/?tour=1');
    }
  };

  return (
    <header className="sticky top-4 z-40 mx-auto max-w-6xl px-4">
      <div className="flex items-center justify-between rounded-full border border-gray-200/80 bg-white/95 px-5 py-3 shadow-sm backdrop-blur">
        {/* Logotipo Terabits */}
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-900 text-sm font-extrabold text-white">
            T
          </span>
          <span className="text-sm font-extrabold tracking-wider text-gray-900">
            TERABITS
          </span>
          <span className="hidden rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-600 sm:inline-block">
            DEPLOY CLOUD
          </span>
        </Link>

        {/* Navegação central */}
        <nav className="hidden items-center gap-6 text-sm font-medium text-gray-600 md:flex">
          <Link
            to="/"
            className={`transition hover:text-gray-900 ${
              location.pathname === '/' ? 'font-semibold text-gray-900' : ''
            }`}
          >
            Projetos
          </Link>
          <Link
            to="/projects/new"
            className={`transition hover:text-gray-900 ${
              location.pathname === '/projects/new' ? 'font-semibold text-gray-900' : ''
            }`}
          >
            Novo Deploy
          </Link>
          <span
            data-tour="vps-status"
            className="inline-flex items-center gap-1.5 text-xs text-gray-400"
          >
            <Server className="h-3.5 w-3.5 text-emerald-500" />
            VPS Local: 4000–4020
          </span>
        </nav>

        {/* Ações direita */}
        <div className="flex items-center gap-2.5">
          <span className="hidden text-xs font-medium text-gray-500 sm:inline">
            {user?.name}
          </span>
          <Link
            to="/projects/new"
            data-tour="new-project-btn"
            className="inline-flex items-center gap-1.5 rounded-full bg-gray-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-gray-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Novo Projeto
          </Link>

          {/* Central de Notificações de Deploy */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={handleToggleNotifications}
              title="Notificações de deploy"
              aria-label="Notificações de deploy"
              className="relative rounded-full border border-gray-200 p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900"
            >
              {permission === 'granted' ? (
                <BellRing className="h-4 w-4 text-blue-600" />
              ) : (
                <Bell className="h-4 w-4" />
              )}
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2.5 w-80 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
                  <span className="text-xs font-bold text-gray-900">
                    Notificações de Deploy
                  </span>
                  {notifications.length > 0 && (
                    <button
                      type="button"
                      onClick={clearNotifications}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-400 transition hover:text-red-600"
                    >
                      <Trash2 className="h-3 w-3" />
                      Limpar
                    </button>
                  )}
                </div>

                {permission === 'default' && (
                  <div className="flex items-center justify-between gap-2 border-b border-blue-100 bg-blue-50/70 px-4 py-2.5">
                    <span className="text-[11px] leading-snug text-blue-800">
                      Receba alertas do navegador quando um deploy concluir.
                    </span>
                    <button
                      type="button"
                      onClick={handleEnableBrowserAlerts}
                      className="shrink-0 rounded-full bg-blue-600 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-blue-700"
                    >
                      Ativar
                    </button>
                  </div>
                )}

                {permission === 'granted' && (
                  <div className="border-b border-emerald-100 bg-emerald-50/60 px-4 py-2 text-[11px] font-medium text-emerald-700">
                    Alertas nativos do navegador ativos.
                  </div>
                )}

                <div className="max-h-72 divide-y divide-gray-100 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="px-4 py-6 text-center text-xs text-gray-400">
                      Nenhum evento de deploy registrado ainda.
                    </p>
                  ) : (
                    notifications.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          if (item.projectId) {
                            navigate(`/projects/${item.projectId}`);
                          }
                        }}
                        className="flex w-full items-start gap-2.5 px-4 py-3 text-left transition hover:bg-gray-50"
                      >
                        {item.type === 'error' ? (
                          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                        ) : (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-xs font-semibold text-gray-900">
                              {item.title}
                            </p>
                            <span className="shrink-0 text-[10px] text-gray-400">
                              {item.createdAt}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] leading-snug text-gray-500">
                            {item.message}
                          </p>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleStartTour}
            data-tour="tour-replay-btn"
            title="Tour guiado da plataforma"
            aria-label="Iniciar tour guiado"
            className="rounded-full border border-gray-200 p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900"
          >
            <CircleHelp className="h-4 w-4" />
          </button>
          <button
            onClick={handleLogout}
            title="Sair"
            className="rounded-full border border-gray-200 p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}