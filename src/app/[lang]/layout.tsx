import type { Metadata, Viewport } from "next";
import { Roboto_Flex } from "next/font/google";
import { preconnect } from "react-dom";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { site, siteUrl } from "@/lib/site";
import { notFound } from "next/navigation";
import { getDictionary, hasLocale, href, locales } from "@/lib/i18n";
import { getBrandFont, getStore } from "@/lib/site-content";
import "../globals.css";

// Fonte provisória, só enquanto o link do Adobe Fonts (Acumin Variable) não
// estiver no CMS. Tem os mesmos três eixos: peso, largura e inclinação.
// preload: false para não ser baixada quando a Acumin já estiver em uso.
const interim = Roboto_Flex({
  subsets: ["latin"],
  axes: ["wdth", "slnt"],
  variable: "--font-interim",
  display: "swap",
  preload: false,
});

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = getDictionary(lang);
  return {
    metadataBase: new URL(siteUrl()),
    title: {
      default: `${site.name} | ${site.person}`,
      template: `%s | ${site.name}`,
    },
    description: t.description,
    alternates: {
      languages: Object.fromEntries(locales.map((l) => [getDictionary(l).htmlLang, href(l, "/")])),
    },
    openGraph: {
      type: "website",
      siteName: site.name,
      title: `${site.name} | ${site.person}`,
      description: t.description,
      locale: t.ogLocale,
      // Imagem padrão de compartilhamento; projetos com foto usam a própria.
      images: [{ url: "/images/og.jpg", width: 1200, height: 630 }],
    },
    twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "light",
};

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const [font, store] = await Promise.all([getBrandFont(), getStore()]);
  if (font.kitUrl) {
    preconnect("https://use.typekit.net", { crossOrigin: "anonymous" });
    preconnect("https://p.typekit.net", { crossOrigin: "anonymous" });
  }
  const brandFont = font.kitUrl ? `"${font.family}"` : "var(--font-interim)";

  return (
    <html
      lang={t.htmlLang}
      className={font.kitUrl ? undefined : interim.variable}
      style={{ "--font-brand": brandFont } as React.CSSProperties}
    >
      <body>
        {/* Web Project do Adobe Fonts; o React põe o link no <head>. */}
        {font.kitUrl ? <link rel="stylesheet" href={font.kitUrl} precedence="default" /> : null}
        <a className="skip-link" href="#conteudo">
          {t.skipLink}
        </a>
        <SiteHeader
          lang={lang}
          labels={{ ...t.nav, home: t.homeLabel }}
          storeUrl={store?.url ?? null}
          languages={locales.map((l) => ({ code: l, name: getDictionary(l).languageName }))}
        />
        <main id="conteudo">{children}</main>
        <SiteFooter lang={lang} />
      </body>
    </html>
  );
}
