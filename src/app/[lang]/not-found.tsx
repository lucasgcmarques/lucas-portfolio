"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MixedTitle } from "@/components/MixedTitle";
import { getDictionary, hasLocale, href } from "@/lib/i18n";

// O not-found não recebe params: o idioma vem do prefixo da URL.
export default function NotFound() {
  const first = (usePathname() ?? "/").split("/")[1] ?? "";
  const lang = hasLocale(first) ? first : "pt";
  const t = getDictionary(lang).notFound;

  return (
    <main id="conteudo" className="container">
      <MixedTitle as="h1" text={t.title} className="page-title" />
      <p style={{ maxWidth: "48ch", color: "var(--muted)", fontSize: "var(--step-1)" }}>
        {t.before}{" "}
        <Link href={href(lang, "/portfolio")} style={{ color: "var(--fg)" }}>
          {t.link}
        </Link>
        .
      </p>
    </main>
  );
}
