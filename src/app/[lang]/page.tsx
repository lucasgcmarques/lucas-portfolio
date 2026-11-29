import Link from "next/link";
import { notFound } from "next/navigation";
import { ElasticWordmark } from "@/components/ElasticWordmark";
import { getDictionary, hasLocale, href } from "@/lib/i18n";
import { site } from "@/lib/site";
import styles from "./landing.module.css";

/**
 * Home em tela cheia, sem rolagem: o header de sempre em cima, OLHONEGRO com
 * letras elásticas no meio e um rodapé fixo embaixo (crédito à esquerda; quem
 * é e o contato à direita). A home com projetos, créditos e loja continua em
 * /home.
 */
export default async function LandingPage({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);

  return (
    <>
      <main id="conteudo" className={styles.screen}>
        <ElasticWordmark label={`${site.name} · ${site.person}`} />
      </main>

      <footer className={styles.footer}>
        <p className={`label ${styles.credit}`}>
          <span className={styles.by}>{t.landing.createdBy}</span> {site.person}
        </p>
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
