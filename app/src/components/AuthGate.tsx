import { FormEvent, ReactNode, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { PLANOS_URL, supabase } from '../supabase';

type Etapa = 'carregando' | 'email' | 'codigo' | 'sem-acesso' | 'liberado';

export function AuthGate({ children }: { children: ReactNode }) {
  const [etapa, setEtapa] = useState<Etapa>('carregando');
  const [email, setEmail] = useState('');
  const [codigo, setCodigo] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function checarAcesso(session: Session | null) {
    if (!session) {
      setEtapa('email');
      return;
    }
    const { data, error } = await supabase.rpc('tem_acesso');
    setEtapa(!error && data === true ? 'liberado' : 'sem-acesso');
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => checarAcesso(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((evento, session) => {
      if (evento === 'SIGNED_IN' || evento === 'SIGNED_OUT') checarAcesso(session);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  async function enviarEmail(e: FormEvent) {
    e.preventDefault();
    setErro('');
    const limpo = email.trim().toLowerCase();
    if (!limpo) return;
    setEnviando(true);
    const { data: pode, error: erroCheck } = await supabase.rpc('pode_entrar', { p_email: limpo });
    if (erroCheck) {
      setEnviando(false);
      setErro('Não foi possível verificar agora. Tente de novo em instantes.');
      return;
    }
    if (!pode) {
      setEnviando(false);
      setErro('Não encontramos uma compra ativa com este e-mail. Use o mesmo e-mail da compra na Kiwify.');
      return;
    }
    const { error } = await supabase.auth.signInWithOtp({
      email: limpo,
      options: { shouldCreateUser: true, emailRedirectTo: window.location.origin + window.location.pathname },
    });
    setEnviando(false);
    if (error) {
      setErro(
        error.status === 429
          ? 'Muitas tentativas. Aguarde alguns minutos e tente de novo.'
          : 'Não foi possível enviar o código: ' + error.message,
      );
      return;
    }
    setEmail(limpo);
    setEtapa('codigo');
  }

  async function confirmarCodigo(e: FormEvent) {
    e.preventDefault();
    setErro('');
    setEnviando(true);
    const { error } = await supabase.auth.verifyOtp({ email, token: codigo.trim(), type: 'email' });
    setEnviando(false);
    if (error) setErro('Código inválido ou expirado. Confira o e-mail ou peça um novo código.');
  }

  async function sair() {
    await supabase.auth.signOut();
    setCodigo('');
    setEtapa('email');
  }

  if (etapa === 'liberado') return <>{children}</>;

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F7FAF8] px-4">
      <div className="w-full max-w-sm rounded-2xl border border-[#DDE7E1] bg-white p-7 shadow-sm">
        <div className="mb-6 flex items-center gap-2.5 font-display text-lg font-extrabold text-[#0F241D]">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#087653] text-white">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="4" y="3" width="16" height="18" rx="2" />
              <path d="M8 8h8M8 12h3M15 12h1M8 16h3M15 16h1" />
            </svg>
          </span>
          <span>
            Planilha <span className="text-[#087653]">Fácil</span>
          </span>
        </div>

        {etapa === 'carregando' && <p className="text-sm text-[#475C53]">Carregando…</p>}

        {etapa === 'email' && (
          <form onSubmit={enviarEmail} className="space-y-4">
            <div>
              <h1 className="text-xl font-bold text-[#0F241D]">Entrar no app</h1>
              <p className="mt-1 text-sm text-[#475C53]">Digite o e-mail que você usou na compra. Vamos enviar um código de acesso.</p>
            </div>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seuemail@exemplo.com"
              className="w-full rounded-lg border border-[#DDE7E1] px-3.5 py-3 text-base outline-none focus:border-[#087653]"
            />
            {erro && <p className="text-sm text-red-600">{erro}</p>}
            <button
              disabled={enviando}
              className="w-full cursor-pointer rounded-lg bg-[#087653] px-4 py-3 text-sm font-semibold text-white hover:bg-[#065E43] disabled:opacity-60"
            >
              {enviando ? 'Enviando…' : 'Receber código'}
            </button>
            <p className="text-center text-sm text-[#475C53]">
              Ainda não comprou?{' '}
              <a href={PLANOS_URL} className="font-semibold text-[#087653] hover:underline">
                Ver planos
              </a>
            </p>
          </form>
        )}

        {etapa === 'codigo' && (
          <form onSubmit={confirmarCodigo} className="space-y-4">
            <div>
              <h1 className="text-xl font-bold text-[#0F241D]">Confira seu e-mail</h1>
              <p className="mt-1 text-sm text-[#475C53]">
                Enviamos um código para <strong>{email}</strong>. Digite abaixo ou toque no link do e-mail. Veja também a caixa de spam.
              </p>
            </div>
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              maxLength={8}
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))}
              placeholder="Código"
              className="w-full rounded-lg border border-[#DDE7E1] px-3.5 py-3 text-center font-mono text-xl tracking-[0.3em] outline-none focus:border-[#087653]"
            />
            {erro && <p className="text-sm text-red-600">{erro}</p>}
            <button
              disabled={enviando || codigo.length < 6}
              className="w-full cursor-pointer rounded-lg bg-[#087653] px-4 py-3 text-sm font-semibold text-white hover:bg-[#065E43] disabled:opacity-60"
            >
              {enviando ? 'Verificando…' : 'Entrar'}
            </button>
            <button
              type="button"
              onClick={() => {
                setErro('');
                setCodigo('');
                setEtapa('email');
              }}
              className="w-full cursor-pointer text-sm font-medium text-[#475C53] hover:text-[#087653]"
            >
              Usar outro e-mail
            </button>
          </form>
        )}

        {etapa === 'sem-acesso' && (
          <div className="space-y-4">
            <h1 className="text-xl font-bold text-[#0F241D]">Acesso não encontrado</h1>
            <p className="text-sm text-[#475C53]">
              Não há uma assinatura ativa para este e-mail. Se você acabou de comprar, aguarde um minuto e entre de novo.
            </p>
            <a
              href={PLANOS_URL}
              className="block w-full rounded-lg bg-[#087653] px-4 py-3 text-center text-sm font-semibold text-white hover:bg-[#065E43]"
            >
              Ver planos
            </a>
            <button onClick={sair} className="w-full cursor-pointer text-sm font-medium text-[#475C53] hover:text-[#087653]">
              Entrar com outro e-mail
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
