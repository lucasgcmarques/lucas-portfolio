import Link from "next/link";
import { href, type Locale } from "@/lib/i18n";
import type { Project } from "@/lib/projects";
import { MediaFrame } from "./MediaFrame";
import { MixedTitle } from "./MixedTitle";
import { PixelLens } from "./PixelLens";
import styles from "./ProjectCard.module.css";

type Props = {
  project: Project;
  lang: Locale;
  /** "wide" ocupa a largura toda, em formato cinema. */
  size?: "default" | "wide";
  priority?: boolean;
  headingLevel?: "h2" | "h3";
  /** "tile": só a imagem, colada nas vizinhas; o título aparece por cima. */
  variant?: "card" | "tile";
};

export function ProjectCard({ project, lang, size = "default", priority = false, headingLevel = "h3", variant = "card" }: Props) {
  const classes = [styles.card, size === "wide" ? styles.wide : "", variant === "tile" ? styles.tile : ""];
  return (
    <article className={classes.filter(Boolean).join(" ")}>
      <Link href={href(lang, `/portfolio/${project.slug}`)} className={styles.link}>
        <PixelLens className={styles.frame}>
          {project.thumbnail ? (
            <MediaFrame media={project.thumbnail} alt="" className={styles.media} priority={priority} />
          ) : (
            <div className={styles.placeholder} aria-hidden="true" />
          )}
        </PixelLens>
        <div className={styles.caption}>
          <MixedTitle as={headingLevel} text={project.title} className={styles.title} />
          <p className={styles.meta}>
            {project.year ? <span>{project.year}</span> : null}
            {project.category ? <span>{project.category}</span> : null}
          </p>
        </div>
      </Link>
    </article>
  );
}
