"use client";

import { useActionState } from "react";
import { login } from "./actions";
import styles from "./admin.module.css";

const ERRORS: Record<string, string> = {
  email: "Este e-mail não tem acesso ao CMS.",
  cancelado: "Login cancelado.",
  sessao: "O login expirou. Tente de novo.",
  google: "O Google não confirmou o login. Tente de novo.",
  "google-off": "O login com Google ainda não está configurado.",
};

/** Entrar com Google; a senha só aparece enquanto o Google não estiver configurado. */
export function LoginForm({ google, password, error }: { google: boolean; password: boolean; error?: string }) {
  const [formError, action, pending] = useActionState(login, null);
  const message = formError ?? (error ? (ERRORS[error] ?? "Não foi possível entrar.") : null);

  return (
    <main className={styles.center}>
      <div className={styles.card}>
        <h1 className={styles.cardTitle}>CMS</h1>
        {google ? (
          <a href="/api/auth/google" className={styles.primary}>
            Entrar com Google
          </a>
        ) : null}
        {password ? (
          <form action={action} className={styles.stack}>
            <label className={styles.field}>
              <span>Senha</span>
              <input type="password" name="password" autoComplete="current-password" required autoFocus={!google} />
            </label>
            <button type="submit" className={styles.primary} disabled={pending}>
              {pending ? "Entrando…" : "Entrar"}
            </button>
          </form>
        ) : null}
        {message ? (
          <p className={styles.error} role="alert">
            {message}
          </p>
        ) : null}
      </div>
    </main>
  );
}
