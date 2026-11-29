import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/SiteFooter";
import { hasLocale } from "@/lib/i18n";

// Páginas com rolagem e o rodapé completo. A home em tela cheia (/) fica fora
// deste grupo e tem o próprio rodapé fixo.
export default async function SiteLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();

  return (
    <>
      <main id="conteudo">{children}</main>
      <SiteFooter lang={lang} />
    </>
  );
}
