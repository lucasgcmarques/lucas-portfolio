import "server-only";
import { artWorks, type ArtWork } from "./art";
import { getContent } from "./content-store";
import {
  defaultFont,
  defaultStore,
  paragraphs,
  safeFamily,
  safeHttpsUrl,
  safeKitUrl,
  type ContactContent,
  type SiteContent,
} from "./content-types";
import { getDictionary, href, type Locale } from "./i18n";
import { site } from "./site";
import { typefaces, type Typeface } from "./typefaces";

/**
 * O que as páginas públicas mostram: o conteúdo do CMS quando existe, ou os
 * valores fixos do código enquanto nada foi salvo no /admin.
 */

export async function getContact(): Promise<ContactContent> {
  const content = await getContent();
  if (content) return content.contact;
  return {
    email: site.contact.email,
    phoneDisplay: site.contact.phoneDisplay,
    whatsapp: site.contact.whatsapp,
    instagramHandle: site.contact.instagram.handle,
    instagramUrl: site.contact.instagram.url,
    others: [...site.contact.others],
  };
}

export async function getAbout(lang: Locale) {
  const content = await getContent();
  const t = getDictionary(lang).about;
  const bio = content ? paragraphs(content.about.bio[lang]) : [];
  return {
    bio: bio.length > 0 ? bio : t.bio,
    art: content?.about.art || "/images/organismo.png",
    artAlt: content?.about.artAlt || t.artAlt,
    credits: content?.about.credits.length ? content.about.credits : [...site.credits],
  };
}

/** Fontes à venda viram blocos grandes do mosaico, que abrem a página da fonte. */
function typefaceWorks(lang: Locale): ArtWork[] {
  return typefaces.map((typeface) => ({
    src: typeface.cover.src,
    kind: "image",
    category: "Fonts",
    alt: typeface.cover.alt[lang],
    title: typeface.name,
    size: "large",
    href: href(lang, `/art/fontes/${typeface.slug}`),
  }));
}

export async function getArtWorks(lang: Locale = "pt"): Promise<ArtWork[]> {
  const content = await getContent();
  const fonts = typefaceWorks(lang);
  if (!content) return [...fonts, ...artWorks];
  return [...fonts, ...cmsArt(content, lang)];
}

function cmsArt(content: SiteContent, lang: Locale): ArtWork[] {
  return content.art
    .filter((work) => work.src && !work.hidden)
    .map((work) => ({
      src: work.src,
      kind: work.kind,
      category: work.category,
      alt: (lang !== "pt" && work.altI18n?.[lang]?.trim()) || work.alt,
      title: work.title || undefined,
      size: work.size,
      poster: work.poster || undefined,
    }));
}

export async function getHeroVideo(): Promise<string | undefined> {
  const content = await getContent();
  return content?.heroVideo || undefined;
}

/** Loja: endereço atual (editável no CMS) ou null se estiver desligada. */
/**
 * Loja: `url` é o endereço no YouDraw; `link` é o que o site mostra e usa nos
 * botões, olhonegro.com/store, que redireciona para lá.
 */
export async function getStore(): Promise<{ url: string; link: string } | null> {
  const content = await getContent();
  const store = content?.store ?? defaultStore;
  const url = safeHttpsUrl(store.url);
  return store.enabled && url ? { url, link: "/store" } : null;
}

/** Fonte da marca: link do Web Project do Adobe Fonts e o nome da família. */
export async function getBrandFont(): Promise<{ kitUrl: string | null; family: string }> {
  const content = await getContent();
  const font = content?.font ?? defaultFont;
  return { kitUrl: safeKitUrl(font.kitUrl), family: safeFamily(font.family) };
}

/** Compra de uma fonte: link do Gumroad (CMS, aba Loja). */
export async function getTypefaceShop(typeface: Typeface): Promise<{ url: string | null }> {
  const content = await getContent();
  const shop = content?.typefaces?.[typeface.slug];
  return { url: safeHttpsUrl(shop?.url || typeface.buyUrl) };
}
