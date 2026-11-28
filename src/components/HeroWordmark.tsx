import type { Media } from "@/lib/projects";
import { site } from "@/lib/site";
import { HeroLogo } from "./HeroLogo";
import { MediaFrame } from "./MediaFrame";
import { vertical, wordmark } from "./logo-paths";
import styles from "./HeroWordmark.module.css";

// Caixas justas da logo (medidas nos paths), para a máscara encostar nas
// bordas sem distorcer: proporção natural de cada versão.
const WORDMARK_BOX = "0.4 20.8 335 61.1";
const VERTICAL_BOX = `0 0 ${vertical.width} ${vertical.height}`;

/**
 * A logo OLHO NEGRO com o trabalho passando por dentro. Fica numa faixa
 * preta colada no header, como o banner da loja.
 */
export function HeroWordmark({
  media,
  role,
  children,
}: {
  media: Media | null;
  role: string;
  /** Linha de baixo da faixa preta: nome, cidade e chamadas. */
  children?: React.ReactNode;
}) {
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <h1 id="hero-title" className="visually-hidden">
        {site.name}, {site.person}, {role}
      </h1>

      <div className={styles.stage}>
        <div className={styles.media} aria-hidden="true">
          {media ? <MediaFrame media={media} alt="" className={styles.mediaFill} priority /> : <div className={styles.beam} />}
        </div>
        <HeroLogo
          variants={[
            { art: wordmark, viewBox: WORDMARK_BOX, className: styles.wide },
            { art: vertical, viewBox: VERTICAL_BOX, className: styles.tall },
          ]}
        />
      </div>
      {children ? <div className={styles.below}>{children}</div> : null}
    </section>
  );
}
