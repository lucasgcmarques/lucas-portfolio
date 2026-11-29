import type { Metadata } from "next";
import Link from "next/link";
import { MixedTitle } from "@/components/MixedTitle";
import { notFound } from "next/navigation";
import { LightboxGroup, type LightboxItem } from "@/components/Lightbox";
import { MediaFrame } from "@/components/MediaFrame";
import { ProjectMedia } from "@/components/ProjectMedia";
import { PixelLens } from "@/components/PixelLens";
import { ReelVideo } from "@/components/ReelVideo";
import { NotionBlocks } from "@/components/notion/NotionBlocks";
import { VideoEmbed } from "@/components/notion/VideoEmbed";
import { formatDateRange } from "@/lib/format";
import { getDictionary, hasLocale, href, locales } from "@/lib/i18n";
import { isVerticalVideoFile, parseVideo } from "@/lib/media";
import { paragraphs } from "@/lib/content-types";
import { getBlocks, getProjectBySlug, getProjects, type Media } from "@/lib/projects";
import styles from "./project.module.css";

export const revalidate = 600;
/** Projetos novos no Notion ganham página sem precisar de um novo deploy. */
export const dynamicParams = true;

type Props = PageProps<"/[lang]/portfolio/[slug]">;

export async function generateStaticParams() {
  const projects = await getProjects();
  return locales.flatMap((lang) => projects.map((project) => ({ lang, slug: project.slug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) return {};
  const project = await getProjectBySlug(slug, lang);
  if (!project) return { title: getDictionary(lang).project.notFound };

  const image = project.thumbnail?.kind === "image" ? project.thumbnail.src : undefined;
  return {
    title: project.title,
    description: project.description || undefined,
    openGraph: {
      title: project.title,
      description: project.description || undefined,
      images: image ? [{ url: image }] : [{ url: "/images/og.jpg", width: 1200, height: 630 }],
    },
  };
}

export default async function ProjectPage({ params }: Props) {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = getDictionary(lang);
  const t = dict.project;
  const project = await getProjectBySlug(slug, lang);
  if (!project) notFound();

  // Projetos do CMS trazem o próprio texto; os outros, os blocos do Notion.
  const fromCms = project.body !== undefined;
  const [blocks, projects] = await Promise.all([
    fromCms ? Promise.resolve([]) : getBlocks(project.id),
    getProjects(lang),
  ]);
  const bodyParagraphs = paragraphs(project.body ?? "");
  const index = projects.findIndex((p) => p.id === project.id);
  // Navegação em volta: depois do último projeto vem o primeiro, e vice-versa.
  const hasSiblings = projects.length > 1 && index >= 0;
  const prev = hasSiblings ? projects[(index - 1 + projects.length) % projects.length] : null;
  const next = hasSiblings ? projects[(index + 1) % projects.length] : null;

  const allVideos = [project.videoUrl, ...project.videos]
    .map((url) => parseVideo(url))
    .filter((video) => video !== null);
  // Vídeo vertical (edição de celular): vai para o topo, ao lado do título,
  // numa composição própria. Os outros vídeos seguem abaixo, como antes.
  const reel = allVideos.find((video) => video.provider === "file" && isVerticalVideoFile(video.src));
  const videos = allVideos.filter((video) => video !== reel);
  // Sem Capa, a primeira foto vira a capa — a não ser que o projeto tenha
  // vídeo: aí o vídeo abre a página e todas as fotos ficam na galeria abaixo.
  const localCover: Media | null =
    !project.cover && allVideos.length === 0 && project.photos[0]
      ? { kind: "image", src: project.photos[0].src }
      : null;
  const cover = project.cover ?? localCover;
  const when = formatDateRange(project.date, project.endDate, dict.dateLocale);

  // Tudo que abre em tela cheia: a capa (se for imagem) e as fotos da galeria.
  const coverAlt = project.photos[0]?.alt || project.title;
  const galleryPhotos = localCover ? project.photos.slice(1) : project.photos;
  const coverExpands = cover?.kind === "image";
  const lightboxItems: LightboxItem[] = [
    ...(coverExpands ? [{ src: cover.src, kind: "image" as const, alt: coverAlt, caption: [project.title] }] : []),
    ...galleryPhotos.map((photo) => ({ src: photo.src, kind: "image" as const, alt: photo.alt, caption: [project.title] })),
  ];

  return (
    <article className="container">
      <header className={`${styles.header} ${reel ? styles.withReel : ""}`}>
        <div className={styles.topNav}>
          <p className={styles.back}>
            <Link href={href(lang, "/portfolio")} className="label weight-link">
              {dict.portfolio.title}
            </Link>
          </p>
          {next ? (
            <Link href={href(lang, `/portfolio/${next.slug}`)} className={`button button-ghost ${styles.nextButton}`} rel="next" title={next.title}>
              {t.nextEvent} <span aria-hidden="true">→</span>
            </Link>
          ) : null}
        </div>
        <div className={styles.intro}>
          <MixedTitle as="h1" text={project.title} className={styles.title} />
          {project.description ? <p className={styles.lead}>{project.description}</p> : null}

          <dl className={styles.facts}>
            {when ? (
              <div>
                <dt>{t.date}</dt>
                <dd>{when}</dd>
              </div>
            ) : null}
            {project.location ? (
              <div>
                <dt>{t.location}</dt>
                <dd>{project.location}</dd>
              </div>
            ) : null}
            {project.category ? (
              <div>
                <dt>{t.category}</dt>
                <dd>{project.category}</dd>
              </div>
            ) : null}
            {project.tags.length > 0 ? (
              <div>
                <dt>{t.tags}</dt>
                <dd>{project.tags.join(", ")}</dd>
              </div>
            ) : null}
          </dl>
        </div>
        {reel && reel.provider === "file" ? (
          <ReelVideo src={reel.src} title={project.title} labels={{ play: t.play, pause: t.pause }} />
        ) : null}
      </header>

      <LightboxGroup
        items={lightboxItems}
        labels={{ close: dict.art.close, previous: dict.art.previous, next: dict.art.next }}
      >
        {cover ? (
          coverExpands ? (
            <div
              className={styles.expandable}
              data-lightbox="0"
              role="button"
              tabIndex={0}
              aria-label={`${dict.art.expand}: ${coverAlt}`}
            >
              <PixelLens className={styles.cover} radius={240} pixel={16}>
                <MediaFrame media={cover} alt={coverAlt} className={styles.coverMedia} priority />
              </PixelLens>
            </div>
          ) : (
            <PixelLens className={styles.cover} radius={240} pixel={16}>
              <MediaFrame media={cover} alt={coverAlt} className={styles.coverMedia} priority />
            </PixelLens>
          )
        ) : null}

        {videos.map((video, index) => (
          <div key={index} className={styles.cover}>
            <VideoEmbed video={video} title={videos.length > 1 ? `${project.title} (${index + 1})` : project.title} />
          </div>
        ))}

        {bodyParagraphs.length > 0 ? (
          <div className={`${styles.body} ${styles.text}`}>
            {bodyParagraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        ) : null}

        {blocks.length > 0 ? (
          <div className={styles.body}>
            <NotionBlocks blocks={blocks} />
          </div>
        ) : null}

        <ProjectMedia
          project={project}
          skipFirstPhoto={Boolean(localCover)}
          lightboxOffset={coverExpands ? 1 : 0}
          labels={{ instagram: t.instagram, photos: t.photos, openInstagram: t.openInstagram, expand: dict.art.expand }}
        />

      </LightboxGroup>

      {prev && next ? (
        <nav className={styles.pager} aria-label={t.others}>
          {[
            { project: prev, label: `← ${t.prevEvent}`, rel: "prev", className: styles.pagerLink },
            { project: next, label: `${t.nextEvent} →`, rel: "next", className: `${styles.pagerLink} ${styles.pagerNext}` },
          ].map(({ project: item, label, rel, className }) => (
            <Link key={rel} href={href(lang, `/portfolio/${item.slug}`)} className={className} rel={rel}>
              {item.thumbnail?.kind === "image" ? (
                // eslint-disable-next-line @next/next/no-img-element -- miniatura pequena do próximo projeto
                <img className={styles.pagerThumb} src={item.thumbnail.src} alt="" loading="lazy" decoding="async" />
              ) : null}
              <span className={styles.pagerText}>
                <span className={`label ${styles.pagerLabel}`}>{label}</span>
                <MixedTitle as="span" text={item.title} className={styles.pagerTitle} />
              </span>
            </Link>
          ))}
        </nav>
      ) : null}
    </article>
  );
}
