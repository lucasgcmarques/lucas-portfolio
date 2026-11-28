import type { Metadata } from "next";
import { MixedTitle } from "@/components/MixedTitle";
import { PortfolioGrid } from "@/components/PortfolioGrid";
import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "@/lib/i18n";
import { getProjects } from "@/lib/projects";

export const revalidate = 600;

export async function generateMetadata({ params }: PageProps<"/[lang]/portfolio">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = getDictionary(lang).portfolio;
  return { title: t.title, description: t.description };
}

export default async function PortfolioPage({ params }: PageProps<"/[lang]/portfolio">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang).portfolio;
  const projects = await getProjects(lang);

  return (
    <div className="container">
      <MixedTitle as="h1" text={t.title} className="page-title" />
      <PortfolioGrid
        projects={projects}
        lang={lang}
        labels={{ all: t.all, filterLabel: t.filterLabel, countWord: t.countWord, empty: t.empty }}
      />
    </div>
  );
}
