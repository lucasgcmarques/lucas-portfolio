import { NextResponse } from "next/server";
import { allowedEmails, googleConfigured, sameToken, startSession, takeOAuth } from "@/lib/admin-auth";

type IdToken = { iss?: string; aud?: string; exp?: number; email?: string; email_verified?: boolean };

/**
 * Volta do Google: confere o state, troca o código pelo id_token e só abre a
 * sessão se o e-mail (verificado) estiver em ADMIN_EMAILS.
 *
 * O id_token vem direto do Google, por HTTPS, na troca do código; por isso a
 * assinatura não precisa ser conferida de novo (OpenID Connect, 3.1.3.7).
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const fail = (code: string) => NextResponse.redirect(new URL(`/admin?erro=${code}`, url.origin));

  if (!googleConfigured()) return fail("google-off");
  const saved = await takeOAuth();
  const state = url.searchParams.get("state");
  const code = url.searchParams.get("code");
  if (url.searchParams.get("error")) return fail("cancelado");
  if (!saved || !state || !code || !sameToken(state, saved.state)) return fail("sessao");

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID as string,
      client_secret: process.env.GOOGLE_CLIENT_SECRET as string,
      code,
      code_verifier: saved.verifier,
      grant_type: "authorization_code",
      redirect_uri: `${url.origin}/api/auth/google/callback`,
    }),
    cache: "no-store",
  });
  if (!response.ok) return fail("google");
  const { id_token: idToken } = (await response.json()) as { id_token?: string };
  if (!idToken) return fail("google");

  let claims: IdToken;
  try {
    claims = JSON.parse(Buffer.from(idToken.split(".")[1], "base64url").toString()) as IdToken;
  } catch {
    return fail("google");
  }
  const validIssuer = claims.iss === "https://accounts.google.com" || claims.iss === "accounts.google.com";
  if (!validIssuer || claims.aud !== process.env.GOOGLE_CLIENT_ID || !claims.exp || claims.exp * 1000 < Date.now()) {
    return fail("google");
  }
  const email = claims.email?.toLowerCase();
  if (!email || claims.email_verified !== true || !allowedEmails().includes(email)) return fail("email");

  await startSession(email);
  return NextResponse.redirect(new URL("/admin", url.origin));
}
