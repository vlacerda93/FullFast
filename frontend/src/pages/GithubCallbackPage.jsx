import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function GithubCallbackPage() {
  const { completeGithubLogin } = useAuth();
  const navigate = useNavigate();
  const processedRef = useRef(false);

  useEffect(() => {
    if (processedRef.current) return;
    processedRef.current = true;

    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const searchParams = new URLSearchParams(window.location.search);
    const token = hashParams.get('token') || searchParams.get('token');
    const oauthError = searchParams.get('error');

    // Limpa o token da barra de endereco e do historico do navegador imediatamente
    window.history.replaceState(null, '', '/auth/github/callback');

    if (oauthError) {
      navigate(`/login?error=${encodeURIComponent(oauthError)}`, { replace: true });
      return;
    }

    if (!token) {
      navigate(
        `/login?error=${encodeURIComponent('Não foi possível concluir o login com GitHub.')}`,
        { replace: true }
      );
      return;
    }

    completeGithubLogin(token)
      .then(() => {
        navigate('/', { replace: true });
      })
      .catch((err) => {
        const message =
          err.response?.data?.message ||
          err.message ||
          'Token de autenticação do GitHub inválido ou expirado.';
        navigate(`/login?error=${encodeURIComponent(message)}`, { replace: true });
      });
  }, [completeGithubLogin, navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAFAFA] px-4">
      <div className="w-full max-w-sm rounded-3xl border border-gray-200/90 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-gray-900 text-base font-extrabold text-white">
          T
        </div>
        <h1 className="mt-4 text-lg font-bold text-gray-900">Conectando com o GitHub...</h1>
        <p className="mt-1.5 text-xs text-gray-500">
          Validando sua conta e carregando o painel da plataforma.
        </p>
      </div>
    </div>
  );
}
