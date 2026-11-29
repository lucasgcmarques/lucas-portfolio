import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArtMosaic } from "@/components/ArtMosaic";
import { MixedTitle } from "@/components/MixedTitle";
import { getDictionary, hasLocale } from "@/lib/i18n";
import { getArtWorks } from "@/lib/site-content";

export async function generateMetadata({ params }: PageProps<"/[lang]/art">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = getDictionary(lang).art;
  return { title: t.title, description: t.description };
}

export default async function ArtPage({ params }: PageProps<"/[lang]/art">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang).art;
  const works = await getArtWorks(lang);

  return (
    <div className="container">
      <MixedTitle as="h1" text={t.title} className="page-title" />
      <ArtMosaic
        works={works}
        labels={{
          all: t.all,
          filterLabel: t.filterLabel,
          countWord: t.countWord,
          empty: t.empty,
          expand: t.expand,
          close: t.close,
          previous: t.previous,
          next: t.next,
        }}
      />
    </div>
  );
}
