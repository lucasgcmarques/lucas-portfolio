import { NextResponse } from "next/server";
import { googleConfigured, pkceChallenge, randomToken, rememberOAuth } from "@/lib/admin-auth";

/** Começa o login do CMS com Google: manda para a tela de escolha de conta. */
export async function GET(request: Request) {
  const origin = new URL(request.url).origin;
  if (!googleConfigured()) return NextResponse.redirect(new URL("/admin?erro=google-off", origin));

  const state = randomToken();
  const verifier = randomToken();
  await rememberOAuth(state, verifier);

  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID as string,
    redirect_uri: `${origin}/api/auth/google/callback`,
    response_type: "code",
    scope: "openid email",
    state,
    code_challenge: pkceChallenge(verifier),
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  return NextResponse.redirect(url);
}
