import Link from "next/link";
import { getDictionary, href, type Locale } from "@/lib/i18n";
import { site } from "@/lib/site";
import { getContact, getStore } from "@/lib/site-content";
import { Logo } from "./Logo";
import { horizontal } from "./logo-paths";
import styles from "./SiteFooter.module.css";

export async function SiteFooter({ lang }: { lang: Locale }) {
  const t = getDictionary(lang);
  const [contact, store] = await Promise.all([getContact(), getStore()]);
  const year = new Date().getFullYear();

  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.inner}`}>
        <div className={styles.cta}>
          <p className={styles.lead}>{t.footer.lead}</p>
          <a className={`mixed ${styles.email}`} href={`mailto:${contact.email}`}>
            {contact.email}
          </a>
        </div>

        <div className={styles.bottom}>
          <Link href={href(lang, "/")} className={styles.brand} aria-label={t.homeLabel}>
            <Logo art={horizontal} className={styles.logo} />
          </Link>

          <ul role="list" className={styles.links}>
            <li>
              <a href={contact.instagramUrl} target="_blank" rel="noopener noreferrer" className="weight-link">
                Instagram
              </a>
            </li>
            <li>
              <a href={contact.whatsapp} target="_blank" rel="noopener noreferrer" className="weight-link">
                WhatsApp
              </a>
            </li>
            {contact.others.map((channel) => (
              <li key={channel.url}>
                <a href={channel.url} target="_blank" rel="noopener noreferrer" className="weight-link">
                  {channel.label}
                </a>
              </li>
            ))}
            {store ? (
              <li>
                <a href={store.url} target="_blank" rel="noopener" className="weight-link">
                  {t.nav.store} <span aria-hidden="true">↗</span>
                </a>
              </li>
            ) : null}
            <li>
              <Link href={href(lang, "/contato")} className="weight-link">
                {t.footer.allContacts}
              </Link>
            </li>
          </ul>

          <p className={styles.legal}>
            © {year} {site.person} · {t.city}
          </p>
        </div>
      </div>
    </footer>
  );
}
