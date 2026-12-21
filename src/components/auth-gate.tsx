import { useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getMyAccess } from "@/lib/connect.functions";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Logo } from "./logo";
import { toast } from "sonner";

export function AuthGate({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const qc = useQueryClient();
  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => { setSession(s); if (!s) qc.clear(); });
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    return () => sub.subscription.unsubscribe();
  }, [qc]);

  if (session === undefined) return <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">Carregando…</div>;
  if (!session) return <SignIn />;
  return <AccessCheck email={session.user.email ?? ""} userId={session.user.id}>{children}</AccessCheck>;
}

function AccessCheck({ email, userId, children }: { email: string; userId: string; children: ReactNode }) {
  const q = useQuery({ queryKey: ["my-access", userId], queryFn: () => getMyAccess() });
  if (q.isPending) return <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">Verificando acesso…</div>;
  if (!q.data?.roles.length) return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm rounded-xl border border-border bg-card p-8 text-center">
        <Logo className="mx-auto size-12" />
        <h1 className="mt-4 font-display text-xl font-bold">Acesso não autorizado</h1>
        <p className="mt-2 text-sm text-muted-foreground">A conta <span className="font-mono text-foreground">{email}</span> não tem permissão para acessar o KIRE Connect.</p>
        <button onClick={() => void signOut()} className="mt-6 h-10 w-full rounded-md bg-primary text-sm font-medium text-primary-foreground">Entrar com outra conta</button>
      </div>
    </div>
  );
  return <>{children}</>;
}

function SignIn() {
  const [busy, setBusy] = useState(false);
  const signIn = async () => {
    setBusy(true);
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (r.error) { toast.error("Não foi possível entrar com o Google"); setBusy(false); }
  };
  return (
    <div className="grid-bg flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm rounded-xl border border-border bg-card p-8 text-center">
        <Logo className="mx-auto size-12" />
        <h1 className="mt-4 font-display text-2xl font-bold">KIRE <span className="text-primary">Connect</span></h1>
        <p className="mt-2 text-sm text-muted-foreground">Entre para acessar a central de integração.</p>
        <button onClick={signIn} disabled={busy} className="mt-6 inline-flex h-10 w-full items-center justify-center gap-3 rounded-md border border-[#747775] bg-[#131314] px-3 text-sm font-medium text-[#E3E3E3] disabled:opacity-60">
          <svg viewBox="0 0 48 48" className="size-5" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>
          Continuar com o Google
        </button>
        <p className="mt-4 text-[11px] text-muted-foreground">Em breve: acesso com KIRE ID.</p>
      </div>
    </div>
  );
}

export async function signOut() { await supabase.auth.signOut(); }
