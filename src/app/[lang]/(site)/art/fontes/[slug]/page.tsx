import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LightboxGroup, type LightboxItem } from "@/components/Lightbox";
import { MixedTitle } from "@/components/MixedTitle";
import { getDictionary, hasLocale, href, locales, type Locale } from "@/lib/i18n";
import { getTypefaceShop } from "@/lib/site-content";
import { getTypeface, typefaces, type Typeface, type TypefaceImage } from "@/lib/typefaces";
import styles from "./typeface.module.css";

export const revalidate = 600;
export const dynamicParams = false;

type Props = PageProps<"/[lang]/art/fontes/[slug]">;

export function generateStaticParams() {
  return locales.flatMap((lang) => typefaces.map((typeface) => ({ lang, slug: typeface.slug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params;
  const typeface = getTypeface(slug);
  if (!hasLocale(lang) || !typeface) return {};
  return {
    title: typeface.name,
    description: typeface.tagline[lang],
    openGraph: {
      title: typeface.name,
      description: typeface.tagline[lang],
      images: [{ url: typeface.cover.src, width: typeface.cover.width, height: typeface.cover.height }],
    },
  };
}

/**
 * Página de uma fonte, no jeito de um projeto do Behance: capa, texto curto,
 * e as pranchas uma depois da outra, sem espaço entre elas. O botão leva
 * para o Gumroad, onde ficam o pagamento e o download.
 */
export default async function TypefacePage({ params }: Props) {
  const { lang, slug } = await params;
  const typeface = getTypeface(slug);
  if (!hasLocale(lang) || !typeface) notFound();
  const dict = getDictionary(lang);
  const t = dict.typeface;
  const shop = await getTypefaceShop(typeface);

  // Todas as imagens abrem em tela cheia, na ordem da página.
  const images = [typeface.cover, ...typeface.rows.flatMap((row) => row.images)];
  const lightboxItems: LightboxItem[] = images.map((image) => ({
    src: image.src,
    kind: "image",
    alt: image.alt[lang],
    caption: [typeface.name],
  }));
  let position = 1;

  return (
    <article className={styles.page}>
      <header className={`container ${styles.header}`}>
        <p className={styles.back}>
          <Link href={href(lang, "/art")} className="label weight-link">
            {dict.art.title}
          </Link>
        </p>
        <div className={styles.headline}>
          <div>
            <MixedTitle as="h1" text={typeface.name} className={styles.title} />
            <p className={styles.lead}>{typeface.tagline[lang]}</p>
          </div>
          <Buy typeface={typeface} shop={shop} lang={lang} />
        </div>
      </header>

      <LightboxGroup
        items={lightboxItems}
        labels={{ close: dict.art.close, previous: dict.art.previous, next: dict.art.next }}
      >
        <div className={styles.column}>
          <Plate image={typeface.cover} index={0} lang={lang} expand={dict.art.expand} priority />

          <div className={styles.about}>
            <p className={styles.intro}>{typeface.intro[lang]}</p>
            <dl className={styles.facts}>
              {typeface.facts.map((fact) => (
                <div key={fact.label.pt}>
                  <dt>{fact.label[lang]}</dt>
                  <dd>{fact.value[lang]}</dd>
                </div>
              ))}
              <div>
                <dt>{t.year}</dt>
                <dd>{typeface.year}</dd>
              </div>
            </dl>
          </div>

          {typeface.rows.map((row, r) => (
            <section key={r} className={styles.section} aria-label={row.title?.[lang]}>
              {row.title || row.text ? (
                <div className={styles.note}>
                  {row.title ? <h2 className={styles.noteTitle}>{row.title[lang]}</h2> : null}
                  {row.text ? <p>{row.text[lang]}</p> : null}
                </div>
              ) : null}
              <div
                className={styles.row}
                data-cols={row.images.length}
                style={{ "--cols": row.images.length } as React.CSSProperties}
              >
                {row.images.map((image) => (
                  <Plate key={image.src} image={image} index={position++} lang={lang} expand={dict.art.expand} />
                ))}
              </div>
            </section>
          ))}
        </div>
      </LightboxGroup>

      <section className={`container ${styles.end}`}>
        <MixedTitle as="h2" text={typeface.name} className={styles.endTitle} />
        <Buy typeface={typeface} shop={shop} lang={lang} />
        <p className={styles.license}>{t.license}</p>
      </section>
    </article>
  );
}

function Plate({
  image,
  index,
  lang,
  expand,
  priority = false,
}: {
  image: TypefaceImage;
  index: number;
  lang: Locale;
  expand: string;
  priority?: boolean;
}) {
  return (
    <div className={styles.plate} data-lightbox={index} role="button" tabIndex={0} aria-label={`${expand}: ${image.alt[lang]}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- pranchas em PNG, leves e com bordas nítidas */}
      <img
        src={image.src}
        alt={image.alt[lang]}
        width={image.width}
        height={image.height}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        decoding="async"
      />
    </div>
  );
}

/** Botão de compra: leva ao Gumroad. Sem link no CMS, avisa que vem em breve. */
function Buy({ typeface, shop, lang }: { typeface: Typeface; shop: { url: string | null; price: string }; lang: Locale }) {
  const t = getDictionary(lang).typeface;
  return (
    <div className={styles.buy}>
      {shop.url ? (
        <a
          href={shop.url}
          className={`button ${styles.buyButton}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${t.download}: ${typeface.name}${shop.price ? `, ${t.from} ${shop.price}` : ""} (${t.newTab})`}
        >
          <span>{t.download}</span>
          {shop.price ? <span className={styles.price}>{shop.price}</span> : null}
          <span aria-hidden="true">↗</span>
        </a>
      ) : (
        <span className={`button button-ghost ${styles.buyButton} ${styles.soon}`} aria-disabled="true">
          {t.soon}
        </span>
      )}
      <p className={styles.via}>{shop.url ? t.via : null}</p>
    </div>
  );
}
