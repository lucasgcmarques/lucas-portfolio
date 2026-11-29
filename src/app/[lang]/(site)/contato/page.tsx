import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CopyEmail } from "@/components/CopyEmail";
import { MixedTitle } from "@/components/MixedTitle";
import { getDictionary, hasLocale } from "@/lib/i18n";
import { getContact, getStore } from "@/lib/site-content";
import styles from "./contact.module.css";

export async function generateMetadata({ params }: PageProps<"/[lang]/contato">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = getDictionary(lang).contact;
  return { title: t.title, description: t.description };
}

export default async function ContactPage({ params }: PageProps<"/[lang]/contato">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = getDictionary(lang);
  const t = dict.contact;
  const [contact, store] = await Promise.all([getContact(), getStore()]);
  const channels = [
    { label: "Instagram", value: contact.instagramHandle, url: contact.instagramUrl },
    { label: "WhatsApp", value: contact.phoneDisplay, url: contact.whatsapp },
    ...contact.others.map((channel) => ({ label: channel.label, value: channel.url.replace(/^https?:\/\/(www\.)?/, ""), url: channel.url })),
    ...(store ? [{ label: dict.nav.store, value: store.url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""), url: store.url }] : []),
  ];

  return (
    <div className={`container ${styles.page}`} data-page="contato">
      <MixedTitle as="h1" text={t.title} className="page-title" />

      <section className={styles.primary} aria-labelledby="email-label">
        <p id="email-label" className={styles.hint}>
          {t.hint}
        </p>
        <a className={`mixed ${styles.email}`} href={`mailto:${contact.email}`}>
          {contact.email}
        </a>
        <div className={styles.copy}>
          <CopyEmail email={contact.email} labels={{ copy: t.copy, copied: t.copied }} />
        </div>
      </section>

      <ul role="list" className={styles.channels}>
        {channels.map((channel) => (
          <li key={channel.label} className={styles.channel}>
            <span className={`label ${styles.channelLabel}`}>{channel.label}</span>
            <a href={channel.url} target="_blank" rel="noopener noreferrer" className={`weight-link ${styles.channelValue}`}>
              {channel.value}
            </a>
          </li>
        ))}
      </ul>

      <p className={styles.location}>
        {t.location}
      </p>
    </div>
  );
}
