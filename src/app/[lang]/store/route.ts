import { NextResponse } from "next/server";
import { getStore } from "@/lib/site-content";
import { defaultStore } from "@/lib/content-types";

/**
 * olhonegro.com/store (e /en/store, /fr/store) leva à loja no YouDraw. O link
 * vem do CMS (aba Loja); com a loja desligada, vai para o link padrão.
 */
export async function GET() {
  const store = await getStore();
  return NextResponse.redirect(store?.url ?? defaultStore.url, 307);
}
