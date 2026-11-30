import Link from "next/link";
import { notFound } from "next/navigation";
import { ArtShapes } from "@/components/ArtShapes";
import { WordSequence } from "@/components/WordSequence";
import { getDictionary, hasLocale, href } from "@/lib/i18n";
import { site } from "@/lib/site";
import styles from "./landing.module.css";

/**
 * Home em tela cheia, sem rolagem: o header de sempre em cima, as palavras
 * com letras elásticas no meio (VJ, CREATIVE CODING... OLHO NEGRO) e um
 * rodapé fixo embaixo, à direita: quem é e o botão de contato. A home com projetos, créditos e loja continua em
 * /home.
 */
export default async function LandingPage({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);

  return (
    <>
      <main id="conteudo" className={styles.screen}>
        {/* A arte OLHO NEGRO: as formas soltas em volta das letras elásticas,
            que trocam de palavra com o tempo (e com um clique). */}
        <ArtShapes anchor='[data-wordmark="stacked"]' />
        <WordSequence label={`${site.name} · ${site.person}`} />
      </main>

      <footer className={styles.footer}>
        <div className={styles.end}>
          <p className={`label ${styles.who}`}>
            <span className={styles.name}>{site.person}</span>
            <span>
              {t.role} · {t.city}
            </span>
          </p>
          <Link href={href(lang, "/contato")} className={`button button-ghost ${styles.contact}`}>
            {t.landing.contact} <span aria-hidden="true">→</span>
          </Link>
        </div>
      </footer>
    </>
  );
}
