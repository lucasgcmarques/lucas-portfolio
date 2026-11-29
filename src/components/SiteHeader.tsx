"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { href, stripLocale, type Locale } from "@/lib/i18n";
import { BrandLogo } from "./BrandLogo";
import { Logo } from "./Logo";
import { eye } from "./logo-paths";
import styles from "./SiteHeader.module.css";

type Props = {
  lang: Locale;
  labels: {
    portfolio: string;
    art: string;
    about: string;
    contact: string;
    store: string;
    newTab: string;
    main: string;
    language: string;
    home: string;
    openMenu: string;
    closeMenu: string;
  };
  /** Link da loja (CMS); null = loja escondida. */
  storeUrl: string | null;
  languages: { code: Locale; name: string }[];
};

export function SiteHeader({ lang, labels, storeUrl, languages }: Props) {
  // Caminho sem o prefixo de idioma, para comparar e trocar de língua.
  const fullPath = usePathname() ?? "/";
  const pathname = stripLocale(fullPath);
  // Menu do celular: abre por cima da página e fecha ao navegar ou com Esc.
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [fullPath]);

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", close);
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", close);
      document.documentElement.style.overflow = "";
    };
  }, [open]);
  const NAV = [
    { href: "/portfolio", label: labels.portfolio },
    { href: "/art", label: labels.art },
    { href: "/sobre", label: labels.about },
    { href: "/contato", label: labels.contact },
  ];

  return (
    <header className={styles.header} data-open={open || undefined}>
      <div className={`container ${styles.inner}`}>
        <Link href={href(lang, "/")} className={styles.brand} aria-label={labels.home}>
          <BrandLogo className={styles.logo} />
          <Logo art={eye} className={styles.eye} />
        </Link>
        <button
          type="button"
          className={styles.toggle}
          aria-expanded={open}
          aria-controls="menu-principal"
          aria-label={open ? labels.closeMenu : labels.openMenu}
          onClick={() => setOpen((value) => !value)}
        >
          <span className={styles.bar} />
          <span className={styles.bar} />
        </button>
        <nav id="menu-principal" aria-label={labels.main} className={styles.navWrap}>
          <ul role="list" className={styles.nav}>
            {NAV.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.href}>
                  <Link
                    href={href(lang, item.href)}
                    className={`label ${styles.link}`}
                    aria-current={active ? "page" : undefined}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
            {storeUrl ? (
              <li>
                <a href={storeUrl} className={`label ${styles.link} ${styles.store}`} target="_blank" rel="noopener">
                  {labels.store}
                  <span aria-hidden="true"> ↗</span>
                  <span className="visually-hidden"> ({labels.newTab})</span>
                </a>
              </li>
            ) : null}
          </ul>
          <ul role="list" className={styles.langs} aria-label={labels.language}>
            {languages.map((language) => (
              <li key={language.code}>
                <Link
                  href={href(language.code, pathname)}
                  hrefLang={language.code}
                  lang={language.code}
                  title={language.name}
                  className={`label ${styles.lang}`}
                  aria-current={language.code === lang ? "true" : undefined}
                >
                  {language.code.toUpperCase()}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
