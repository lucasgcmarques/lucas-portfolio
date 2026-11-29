/**
 * Formato do conteúdo editável pelo CMS (/admin). Tudo fica num único JSON
 * guardado no Vercel Blob; cada salvamento grava uma versão nova.
 *
 * Os textos fixos da interface (menu, botões, traduções) continuam em
 * i18n.ts. Aqui fica só o que muda: projetos, Art, Sobre, Contato e mídias.
 */

import type { ArtCategory } from "./art";

/** Idiomas além do português (o português é o texto principal de cada campo). */
export type ExtraLang = "en" | "fr";
export const extraLangs: ExtraLang[] = ["en", "fr"];

/** Tradução de um texto curto; vazio = usa o português. */
export type AltI18n = Partial<Record<ExtraLang, string>>;

export type Photo = {
  src: string;
  alt: string;
  altI18n?: AltI18n;
  /** Fica guardada no CMS, mas não aparece no site. */
  hidden?: boolean;
};

export type ProjectEntry = {
  id: string;
  /** Final da URL (/portfolio/<slug>). Vazio = gerado a partir do título. */
  slug: string;
  title: string;
  /** Resumo curto que aparece abaixo do título. */
  description: string;
  /** Texto longo da página do projeto. Parágrafos separados por linha em branco. */
  body: string;
  category: string;
  tags: string[];
  /** AAAA-MM-DD */
  date: string;
  endDate: string;
  location: string;
  featured: boolean;
  published: boolean;
  /** Imagem ou vídeo de capa. Vazio = primeira foto. */
  cover: string;
  photos: Photo[];
  /** Links do YouTube/Vimeo ou vídeos enviados. No YouTube, "&t=62" começa em 1:02. */
  videos: string[];
  instagram: string[];
  /** Textos em inglês e francês. Campo vazio = o site mostra o português. */
  translations?: Partial<Record<ExtraLang, ProjectTranslation>>;
};

export type ProjectTranslation = {
  title?: string;
  description?: string;
  body?: string;
  location?: string;
  tags?: string[];
};

/** Campos de um projeto que têm versão em inglês e francês. */
export const translatableFields = ["title", "location", "description", "body", "tags"] as const;

export type ArtEntry = {
  id: string;
  src: string;
  kind: "image" | "video";
  category: ArtCategory;
  alt: string;
  altI18n?: AltI18n;
  title: string;
  size: "small" | "wide" | "tall" | "large";
  /** Quadro do vídeo mostrado enquanto ele carrega. */
  poster?: string;
  /** Fica guardado no CMS, mas não aparece no site. */
  hidden?: boolean;
};

export type Localized = { pt: string; en: string; fr: string };

export type AboutContent = {
  /** Bio por idioma. Parágrafos separados por linha em branco; vazio = texto padrão. */
  bio: Localized;
  art: string;
  artAlt: string;
  /** Palcos e artistas (Home). */
  credits: string[];
};

export type ContactContent = {
  email: string;
  phoneDisplay: string;
  whatsapp: string;
  instagramHandle: string;
  instagramUrl: string;
  others: { label: string; url: string }[];
};

/** Loja externa (hoje na YouDraw). O endereço é temporário: troque aqui. */
export type StoreContent = {
  url: string;
  /** Mostra "Loja" no menu, no rodapé e o convite na Home. */
  enabled: boolean;
};

/** Fonte da marca, carregada de um Web Project do Adobe Fonts. */
export type FontContent = {
  /** Link de incorporação: https://use.typekit.net/xxxxxxx.css */
  kitUrl: string;
  /** Nome do font-family que o Adobe Fonts informa (ex.: acumin-variable). */
  family: string;
};

/** Venda de uma fonte (Gumroad): link do produto e o preço mostrado no botão. */
export type TypefaceShop = { url: string; price: string };

export const defaultStore: StoreContent = { url: "https://youdraw.store/olhonegro", enabled: true };
export const defaultFont: FontContent = { kitUrl: "", family: "acumin-variable" };

export type SiteContent = {
  version: 1;
  updatedAt: string;
  /** Vídeo que passa por dentro da logo OLHO NEGRO. */
  heroVideo: string;
  projects: ProjectEntry[];
  art: ArtEntry[];
  about: AboutContent;
  contact: ContactContent;
  /** Opcionais: conteúdos salvos antes de existirem usam os valores padrão. */
  store?: StoreContent;
  font?: FontContent;
  /** Por slug da fonte (src/lib/typefaces.ts). */
  typefaces?: Record<string, TypefaceShop>;
};

/** Aceita só links https (a loja muda de domínio, mas nunca para outro protocolo). */
export function safeHttpsUrl(value: string): string | null {
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

/** Link do Adobe Fonts válido: https://use.typekit.net/<id>.css */
export function safeKitUrl(value: string): string | null {
  const match = value.trim().match(/^https:\/\/use\.typekit\.net\/([a-z0-9]+)\.css$/i);
  return match ? `https://use.typekit.net/${match[1]}.css` : null;
}

/** Nome de fonte seguro para ir dentro do CSS. */
export function safeFamily(value: string): string {
  return value.trim().replace(/[^a-z0-9 _-]/gi, "") || defaultFont.family;
}

/** Quantos campos de texto do projeto ainda estão sem tradução no idioma. */
export function missingTranslations(project: ProjectEntry, lang: ExtraLang): string[] {
  const t = project.translations?.[lang] ?? {};
  const missing: string[] = [];
  if (project.title && !t.title?.trim()) missing.push("título");
  if (project.location && !t.location?.trim()) missing.push("local");
  if (project.description && !t.description?.trim()) missing.push("resumo");
  if (project.body && !t.body?.trim()) missing.push("texto");
  if (project.tags.length && !t.tags?.length) missing.push("tags");
  const photos = project.photos.filter((photo) => photo.alt && !photo.altI18n?.[lang]?.trim()).length;
  if (photos) missing.push(`${photos} ${photos === 1 ? "descrição de foto" : "descrições de fotos"}`);
  return missing;
}

export function isVideoUrl(src: string): boolean {
  return /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(src);
}

export function paragraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

export function newId(): string {
  return Math.random().toString(36).slice(2, 10);
}
