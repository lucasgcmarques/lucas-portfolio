import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

/**
 * Login do /admin.
 *
 * - Com Google (recomendado): GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET,
 *   ADMIN_EMAILS (e-mails liberados, separados por vírgula) e AUTH_SECRET
 *   (texto aleatório que assina o cookie). Com isso configurado, o login por
 *   senha é desligado.
 * - Só com senha: ADMIN_PASSWORD. Serve até o Google estar configurado.
 *
 * Ao entrar, o navegador recebe um cookie assinado com o e-mail de quem
 * entrou. Tirar um e-mail de ADMIN_EMAILS derruba a sessão dele; trocar o
 * AUTH_SECRET (ou a senha) derruba todas.
 */

const COOKIE = "admin_session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 dias
const PASSWORD_USER = "senha";

function signingKey(): string | null {
  if (process.env.AUTH_SECRET) return `olho-negro-admin:${process.env.AUTH_SECRET}`;
  const password = process.env.ADMIN_PASSWORD;
  return password ? `olho-negro-admin:${password}` : null;
}

function sign(value: string, key: string): string {
  return createHmac("sha256", key).update(value).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/** E-mails que podem entrar com Google (minúsculas). */
export function allowedEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function googleConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.AUTH_SECRET && allowedEmails().length,
  );
}

/** A senha só vale enquanto o login com Google não estiver configurado. */
export function passwordEnabled(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD) && !googleConfigured();
}

export function adminConfigured(): boolean {
  return googleConfigured() || passwordEnabled();
}

export function checkPassword(attempt: string): boolean {
  const password = process.env.ADMIN_PASSWORD;
  if (!password || !passwordEnabled()) return false;
  // Compara os hashes para não vazar o tamanho da senha pelo tempo de resposta.
  return safeEqual(sign(attempt, "check"), sign(password, "check"));
}

/** Abre a sessão. `email` = quem entrou com Google; sem e-mail = login por senha. */
export async function startSession(email?: string): Promise<void> {
  const key = signingKey();
  if (!key) return;
  const expires = String(Date.now() + MAX_AGE * 1000);
  const user = Buffer.from(email ?? PASSWORD_USER).toString("base64url");
  const payload = `${expires}.${user}`;
  (await cookies()).set(COOKIE, `${payload}.${sign(payload, key)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

export async function isAdmin(): Promise<boolean> {
  const key = signingKey();
  if (!key) return false;
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return false;
  const [expires, user, signature] = value.split(".");
  if (!expires || !user || !signature || Number(expires) < Date.now()) return false;
  if (!safeEqual(signature, sign(`${expires}.${user}`, key))) return false;
  const who = Buffer.from(user, "base64url").toString();
  // Sessão de senha só vale enquanto a senha vale; a do Google, enquanto o
  // e-mail estiver na lista.
  return who === PASSWORD_USER ? passwordEnabled() : allowedEmails().includes(who);
}

/* ---------- Google (OAuth 2.0 / OpenID Connect, com PKCE) ---------- */

const OAUTH_COOKIE = "admin_oauth";

export function randomToken(): string {
  return randomBytes(32).toString("base64url");
}

/** Desafio S256 do PKCE: base64url(sha256(verificador)). */
export function pkceChallenge(verifier: string): string {
  return createHash("sha256").update(verifier).digest("base64url");
}

/** Guarda state + verificador do PKCE num cookie curto (10 min). */
export async function rememberOAuth(state: string, verifier: string): Promise<void> {
  (await cookies()).set(OAUTH_COOKIE, `${state}.${verifier}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth",
    maxAge: 600,
  });
}

export async function takeOAuth(): Promise<{ state: string; verifier: string } | null> {
  const jar = await cookies();
  const value = jar.get(OAUTH_COOKIE)?.value;
  jar.delete({ name: OAUTH_COOKIE, path: "/api/auth" });
  const [state, verifier] = value?.split(".") ?? [];
  return state && verifier ? { state, verifier } : null;
}

export function sameToken(a: string, b: string): boolean {
  return safeEqual(a, b);
}
