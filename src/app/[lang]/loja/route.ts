import { NextResponse } from "next/server";
import { getStore } from "@/lib/site-content";

/**
 * Endereço curto e fixo da loja (olhonegro…/loja). Leva para o link salvo no
 * CMS; quando a loja mudar de domínio, este link continua valendo.
 */
export async function GET(request: Request) {
  const store = await getStore();
  // Temporário (307): o destino muda quando o domínio da loja mudar.
  return NextResponse.redirect(store?.url ?? new URL("/", request.url), 307);
}
