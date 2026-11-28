import Link from "next/link";
import { notFound } from "next/navigation";
import { HeroWordmark } from "@/components/HeroWordmark";
import { MixedTitle } from "@/components/MixedTitle";
import { ProjectCard } from "@/components/ProjectCard";
import { getDictionary, hasLocale, href } from "@/lib/i18n";
import { getProjects, pickFeatured, pickHeroMedia } from "@/lib/projects";
import { site } from "@/lib/site";
import { getAbout, getHeroVideo, getStore } from "@/lib/site-content";
import styles from "./home.module.css";

export const revalidate = 600;

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);

  const [projects, about, heroVideo, store] = await Promise.all([
    getProjects(lang),
    getAbout(lang),
    getHeroVideo(),
    getStore(),
  ]);
  const featured = pickFeatured(projects);
  const [lead, ...rest] = featured;

  return (
    <>
      <HeroWordmark media={pickHeroMedia(projects, heroVideo)} role={t.role}>
        <div className={styles.intro}>
          <p className={styles.who}>
            <span className={`mixed ${styles.name}`}>{site.person}</span>
            <span className={styles.role}>
              {t.role} · {t.city}
            </span>
          </p>
          <p className={styles.actions}>
            <Link href={href(lang, "/portfolio")} className={`button button-ghost ${styles.ghostOnDark}`}>
              {t.home.seePortfolio}
            </Link>
            <Link href={href(lang, "/contato")} className={`button ${styles.onDark}`}>
              {t.home.talk} <span aria-hidden="true">→</span>
            </Link>
          </p>
        </div>
      </HeroWordmark>

      {lead ? (
        <section className={`container ${styles.featured}`} aria-labelledby="destaques">
          <MixedTitle id="destaques" text={t.home.featured} className="section-title" />
          <ProjectCard project={lead} lang={lang} size="wide" priority />
          {rest.length > 0 ? (
            <div className={styles.featuredGrid}>
              {rest.map((project) => (
                <ProjectCard key={project.id} project={project} lang={lang} />
              ))}
            </div>
          ) : null}
          <p className={styles.more}>
            <Link href={href(lang, "/portfolio")} className="button button-ghost">
              {t.home.allProjects(projects.length)} <span aria-hidden="true">→</span>
            </Link>
          </p>
        </section>
      ) : null}

      <section className={`container ${styles.credits}`} aria-labelledby="creditos">
        <MixedTitle id="creditos" text={t.home.credits} className="section-title" />
        {/* Um nome em Black, o seguinte em Thin: o jogo de pesos da marca. */}
        <ul role="list" className={styles.creditList}>
          {about.credits.map((credit) => (
            <li key={credit}>{credit}</li>
          ))}
        </ul>
      </section>

      {store ? (
        <section className={styles.store} aria-labelledby="loja">
          <div className={`container ${styles.storeInner}`}>
            <MixedTitle id="loja" text={t.home.store.title} className={styles.storeTitle} />
            <p className={styles.storeText}>{t.home.store.text}</p>
            <p>
              <a href={store.url} className={`button ${styles.onDark}`} target="_blank" rel="noopener">
                {t.home.store.cta} <span aria-hidden="true">↗</span>
                <span className="visually-hidden"> ({t.nav.newTab})</span>
              </a>
            </p>
          </div>
        </section>
      ) : null}
    </>
  );
}
