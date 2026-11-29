"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { artCategories } from "@/lib/art";
import { uniqueSlugs } from "@/lib/slug";
import { typefaces } from "@/lib/typefaces";
import {
  defaultFont,
  defaultStore,
  extraLangs,
  safeHttpsUrl,
  safeKitUrl,
  isVideoUrl,
  missingTranslations,
  newId,
  type ArtEntry,
  type ExtraLang,
  type ProjectTranslation,
  type ContactContent,
  type FontContent,
  type StoreContent,
  type TypefaceShop,
  type Photo,
  type ProjectEntry,
  type SiteContent,
} from "@/lib/content-types";
import { Lightbox, type LightboxItem } from "@/components/Lightbox";
import { logout, saveContent } from "./actions";
import { BankButton, MediaBankProvider } from "./MediaBank";
import { uploadMedia } from "./upload";
import styles from "./admin.module.css";

type Tab = "portfolio" | "art" | "about" | "contact" | "hero" | "store" | "font";
/** Idioma que o CMS está editando. "pt" é o texto principal. */
type EditLang = "pt" | ExtraLang;

const LANGS: { id: EditLang; label: string; name: string }[] = [
  { id: "pt", label: "PT", name: "português" },
  { id: "en", label: "EN", name: "inglês" },
  { id: "fr", label: "FR", name: "francês" },
];

const TABS: { id: Tab; label: string }[] = [
  { id: "portfolio", label: "Portfólio" },
  { id: "art", label: "Art" },
  { id: "about", label: "Sobre" },
  { id: "contact", label: "Contato" },
  { id: "hero", label: "Home" },
  { id: "store", label: "Loja" },
  { id: "font", label: "Fonte" },
];

const SIZES: { value: ArtEntry["size"]; label: string }[] = [
  { value: "small", label: "Pequeno" },
  { value: "wide", label: "Largo" },
  { value: "tall", label: "Alto" },
  { value: "large", label: "Grande" },
];

function move<T>(list: T[], index: number, delta: number): T[] {
  const target = index + delta;
  if (target < 0 || target >= list.length) return list;
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export function AdminEditor({
  initial,
  firstSave,
  blobReady,
}: {
  initial: SiteContent;
  firstSave: boolean;
  blobReady: boolean;
}) {
  const [content, setContent] = useState(initial);
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const [tab, setTab] = useState<Tab>("portfolio");
  const [lang, setLang] = useState<EditLang>("pt");
  const [status, setStatus] = useState<string | null>(
    firstSave ? "Este é o conteúdo atual do site. Salve uma vez para o site passar a usar o CMS." : null,
  );
  const [saving, startSaving] = useTransition();
  const dirty = JSON.stringify(content) !== saved;

  // Aviso ao fechar a aba com alterações não salvas.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function save() {
    startSaving(async () => {
      // Endereço vazio vira fixo no primeiro salvamento: mudar o título depois
      // não quebra links já compartilhados.
      const slugs = uniqueSlugs(content.projects.map((p) => ({ id: p.id, title: p.title, override: p.slug })));
      const next = { ...content, projects: content.projects.map((p) => (p.slug ? p : { ...p, slug: slugs.get(p.id)! })) };
      const result = await saveContent(next);
      if (result.ok) {
        setContent(next);
        setSaved(JSON.stringify(next));
        setStatus(`Salvo às ${new Date(result.savedAt!).toLocaleTimeString("pt-BR")}. O site já foi atualizado.`);
      } else {
        setStatus(result.error ?? "Erro ao salvar.");
      }
    });
  }

  return (
    <div className={styles.shell}>
      <header className={styles.top}>
        <p className={styles.brand}>Olho Negro · CMS</p>
        <nav className={styles.tabs} aria-label="Seções">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={styles.tab}
              aria-pressed={tab === item.id}
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <div className={styles.langSwitch} role="group" aria-label="Idioma em edição">
          {LANGS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={styles.tab}
              aria-pressed={lang === item.id}
              title={`Editar os textos em ${item.name}`}
              onClick={() => setLang(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className={styles.topActions}>
          <a href="/" target="_blank" rel="noopener" className={styles.ghost}>
            Ver site
          </a>
          <button type="button" className={styles.primary} onClick={save} disabled={saving || (!dirty && !firstSave) || !blobReady}>
            {saving ? "Salvando…" : dirty ? "Salvar alterações" : "Salvar"}
          </button>
          <form action={logout}>
            <button type="submit" className={styles.ghost}>
              Sair
            </button>
          </form>
        </div>
      </header>

      {!blobReady ? (
        <p className={styles.banner}>
          O armazenamento não está configurado aqui: falta <code>BLOB_READ_WRITE_TOKEN</code> no <code>.env.local</code>.
          Dá para ver o conteúdo, mas não salvar nem enviar arquivos.
        </p>
      ) : null}
      {status ? (
        <p className={styles.banner} role="status">
          {status}
        </p>
      ) : null}

      <MediaBankProvider content={content}>
      <main className={styles.main}>
        {tab === "portfolio" ? (
          <ProjectsEditor
            lang={lang}
            projects={content.projects}
            onChange={(projects) => setContent((c) => ({ ...c, projects }))}
          />
        ) : null}
        {tab === "art" ? (
          <ArtEditor lang={lang} works={content.art} onChange={(art) => setContent((c) => ({ ...c, art }))} />
        ) : null}
        {tab === "about" ? (
          <section className={styles.form}>
            <h2 className={styles.sectionTitle}>Sobre</h2>
            {(["pt", "en", "fr"] as const).filter((l) => l === lang).map((lang) => (
              <label key={lang} className={styles.field}>
                <span>Bio ({lang.toUpperCase()}) · parágrafos separados por uma linha em branco</span>
                <textarea
                  rows={9}
                  value={content.about.bio[lang]}
                  onChange={(e) =>
                    setContent((c) => ({ ...c, about: { ...c.about, bio: { ...c.about.bio, [lang]: e.target.value } } }))
                  }
                />
              </label>
            ))}
            <MediaField
              label="Arte da página"
              value={content.about.art}
              accept="image/*"
              onChange={(art) => setContent((c) => ({ ...c, about: { ...c.about, art } }))}
            />
            <TextField
              label="Descrição da arte (acessibilidade)"
              value={content.about.artAlt}
              onChange={(artAlt) => setContent((c) => ({ ...c, about: { ...c.about, artAlt } }))}
            />
            <label className={styles.field}>
              <span>Palcos e artistas (Home) · um por linha</span>
              <textarea
                rows={8}
                value={content.about.credits.join("\n")}
                onChange={(e) =>
                  setContent((c) => ({
                    ...c,
                    about: { ...c.about, credits: e.target.value.split("\n") },
                  }))
                }
                onBlur={() =>
                  setContent((c) => ({
                    ...c,
                    about: { ...c.about, credits: c.about.credits.map((s) => s.trim()).filter(Boolean) },
                  }))
                }
              />
            </label>
          </section>
        ) : null}
        {tab === "contact" ? (
          <ContactEditor contact={content.contact} onChange={(contact) => setContent((c) => ({ ...c, contact }))} />
        ) : null}
        {tab === "hero" ? (
          <section className={styles.form}>
            <h2 className={styles.sectionTitle}>Home</h2>
            <MediaField
              label="Vídeo dentro das letras OLHO NEGRO"
              value={content.heroVideo}
              accept="video/*,image/*"
              onChange={(heroVideo) => setContent((c) => ({ ...c, heroVideo }))}
            />
            <p className={styles.muted}>Os projetos em destaque da Home são os marcados como “Destaque” no Portfólio.</p>
          </section>
        ) : null}
        {tab === "store" ? (
          <StoreEditor
            store={content.store ?? defaultStore}
            onChange={(store) => setContent((c) => ({ ...c, store }))}
            shops={content.typefaces ?? {}}
            onShops={(shops) => setContent((c) => ({ ...c, typefaces: shops }))}
          />
        ) : null}
        {tab === "font" ? (
          <FontEditor font={content.font ?? defaultFont} onChange={(font) => setContent((c) => ({ ...c, font }))} />
        ) : null}
      </main>
      </MediaBankProvider>
    </div>
  );
}

const LIGHTBOX_LABELS = { close: "Fechar", previous: "Anterior", next: "Próxima" };

/** Lightbox do CMS: abre a lista na posição clicada e passa com as setas. */
function useAdminLightbox(items: LightboxItem[]) {
  const [open, setOpen] = useState<number | null>(null);
  const node =
    open !== null && items[open] ? (
      <Lightbox
        items={items}
        index={open}
        labels={LIGHTBOX_LABELS}
        onMove={(delta) => setOpen((i) => (i === null ? i : (i + delta + items.length) % items.length))}
        onClose={() => setOpen(null)}
      />
    ) : null;
  return [setOpen, node] as const;
}

/* ---------- Portfólio ---------- */

function emptyProject(): ProjectEntry {
  return {
    id: newId(),
    slug: "",
    title: "Novo projeto",
    description: "",
    body: "",
    category: "",
    tags: [],
    date: new Date().toISOString().slice(0, 10),
    endDate: "",
    location: "",
    featured: false,
    published: false,
    cover: "",
    photos: [],
    videos: [],
    instagram: [],
  };
}

function ProjectsEditor({
  lang,
  projects,
  onChange,
}: {
  lang: EditLang;
  projects: ProjectEntry[];
  onChange: (p: ProjectEntry[]) => void;
}) {
  const [selected, setSelected] = useState<string | null>(projects[0]?.id ?? null);
  const [query, setQuery] = useState("");
  const project = projects.find((p) => p.id === selected) ?? null;
  const categories = useMemo(() => [...new Set(projects.map((p) => p.category).filter(Boolean))], [projects]);
  const sorted = [...projects].sort((a, b) => b.date.localeCompare(a.date));
  const visible = sorted.filter((p) =>
    `${p.title} ${p.translations?.en?.title ?? ""} ${p.translations?.fr?.title ?? ""}`.toLowerCase().includes(query.toLowerCase()),
  );
  const pending = lang === "pt" ? 0 : projects.filter((p) => missingTranslations(p, lang).length > 0).length;
  const tr: ProjectTranslation = (lang !== "pt" && project?.translations?.[lang]) || {};

  /** Atualiza a tradução do projeto no idioma em edição. */
  function updateTr(patch: ProjectTranslation) {
    if (!project || lang === "pt") return;
    update({ translations: { ...project.translations, [lang]: { ...project.translations?.[lang], ...patch } } });
  }

  function update(patch: Partial<ProjectEntry>) {
    if (!project) return;
    onChange(projects.map((p) => (p.id === project.id ? { ...p, ...patch } : p)));
  }

  function add() {
    const fresh = emptyProject();
    onChange([fresh, ...projects]);
    setSelected(fresh.id);
  }

  function remove() {
    if (!project || !confirm(`Apagar “${project.title}”? Dá para desfazer só fechando sem salvar.`)) return;
    onChange(projects.filter((p) => p.id !== project.id));
    setSelected(null);
  }

  return (
    <div className={styles.split}>
      <aside className={styles.sidebar}>
        <button type="button" className={styles.primary} onClick={add}>
          + Novo projeto
        </button>
        {lang !== "pt" ? (
          <p className={styles.muted}>
            {pending ? `${pending} de ${projects.length} projetos com tradução incompleta` : "Todos os projetos traduzidos ✓"}
          </p>
        ) : null}
        <input
          type="search"
          placeholder="Buscar projeto"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className={styles.search}
        />
        <ul role="list" className={styles.list}>
          {visible.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                className={styles.listItem}
                aria-current={p.id === selected ? "true" : undefined}
                onClick={() => setSelected(p.id)}
              >
                <span>{p.title || "Sem título"}</span>
                <span className={styles.muted}>
                  {p.date.slice(0, 4)}
                  {p.published ? "" : " · oculto"}
                  {p.featured ? " · destaque" : ""}
                  {extraLangs.map((l) =>
                    missingTranslations(p, l).length ? (
                      <span key={l} className={styles.warn}>
                        {" "}· falta {l.toUpperCase()}
                      </span>
                    ) : null,
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </aside>

      {project ? (
        <section className={styles.form} key={project.id}>
          <div className={styles.row}>
            <h2 className={styles.sectionTitle}>{project.title || "Sem título"}</h2>
            <button type="button" className={styles.danger} onClick={remove}>
              Apagar projeto
            </button>
          </div>
          <div className={styles.checks}>
            <label>
              <input type="checkbox" checked={project.published} onChange={(e) => update({ published: e.target.checked })} />
              Publicado (desmarque para ocultar do site)
            </label>
            <label>
              <input type="checkbox" checked={project.featured} onChange={(e) => update({ featured: e.target.checked })} />
              Destaque na Home
            </label>
          </div>
          {lang !== "pt" ? (
            <p className={styles.langNote}>
              Editando a versão em <strong>{LANGS.find((l) => l.id === lang)!.name}</strong>. Campo vazio = o site mostra o português.
              {missingTranslations(project, lang).length ? (
                <span className={styles.warn}> Falta: {missingTranslations(project, lang).join(", ")}.</span>
              ) : (
                <span> Tudo traduzido ✓</span>
              )}
            </p>
          ) : null}
          <LangText
            label="Título"
            lang={lang}
            pt={project.title}
            value={lang === "pt" ? project.title : tr.title ?? ""}
            onChange={(title) => (lang === "pt" ? update({ title }) : updateTr({ title }))}
          />
          <div className={styles.grid2}>
            <label className={styles.field}>
              <span>Categoria</span>
              <input list="categorias" value={project.category} onChange={(e) => update({ category: e.target.value })} />
              <datalist id="categorias">
                {categories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </label>
            <TextField
              label="Endereço (fim da URL; vazio = gerado do título ao salvar, e depois fica fixo)"
              value={project.slug}
              onChange={(slug) => update({ slug })}
            />
            <TextField label="Data" type="date" value={project.date} onChange={(date) => update({ date })} />
            <TextField label="Data final (opcional)" type="date" value={project.endDate} onChange={(endDate) => update({ endDate })} />
          </div>
          <LangText
            label="Local"
            lang={lang}
            pt={project.location}
            value={lang === "pt" ? project.location : tr.location ?? ""}
            onChange={(location) => (lang === "pt" ? update({ location }) : updateTr({ location }))}
          />
          <LangText
            label="Resumo (abaixo do título)"
            lang={lang}
            rows={3}
            pt={project.description}
            value={lang === "pt" ? project.description : tr.description ?? ""}
            onChange={(description) => (lang === "pt" ? update({ description }) : updateTr({ description }))}
          />
          <LangText
            label="Texto da página · parágrafos separados por uma linha em branco"
            lang={lang}
            rows={10}
            pt={project.body}
            value={lang === "pt" ? project.body : tr.body ?? ""}
            onChange={(body) => (lang === "pt" ? update({ body }) : updateTr({ body }))}
          />
          <TagsField
            lang={lang}
            pt={project.tags}
            value={lang === "pt" ? project.tags : tr.tags ?? []}
            onChange={(tags) => (lang === "pt" ? update({ tags }) : updateTr({ tags }))}
          />
          <MediaField
            label="Capa (imagem ou vídeo; vazio = o vídeo do projeto, se houver, ou a primeira foto)"
            value={project.cover}
            accept="image/*,video/*"
            onChange={(cover) => update({ cover })}
          />
          <PhotosField lang={lang} photos={project.photos} onChange={(photos) => update({ photos })} />
          <LinksField
            label="Vídeos (link do YouTube/Vimeo ou envio do computador; no YouTube, &t=62 começa em 1:02). Vídeo vertical de celular: ponha 9x16 no nome do arquivo (ex.: show-9x16.mp4) para ele aparecer ao lado do título"
            links={project.videos}
            uploadAccept="video/*"
            onChange={(videos) => update({ videos })}
          />
          <LinksField
            label="Posts do Instagram"
            links={project.instagram}
            onChange={(instagram) => update({ instagram })}
          />
        </section>
      ) : (
        <p className={styles.muted}>Escolha um projeto na lista ou crie um novo.</p>
      )}
    </div>
  );
}

/* ---------- Art ---------- */

/** Espalha as categorias ao longo do mosaico, mantendo a ordem dentro de cada uma. */
function interleave(works: ArtEntry[]): ArtEntry[] {
  const groups = new Map<string, ArtEntry[]>();
  for (const work of works) groups.set(work.category, [...(groups.get(work.category) ?? []), work]);
  const position = new Map<string, number>();
  for (const group of groups.values()) group.forEach((work, i) => position.set(work.id, (i + 0.5) / group.length));
  return [...works].sort((a, b) => position.get(a.id)! - position.get(b.id)!);
}

function ArtEditor({
  lang,
  works,
  onChange,
}: {
  lang: EditLang;
  works: ArtEntry[];
  onChange: (w: ArtEntry[]) => void;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [filter, setFilter] = useState<ArtEntry["category"] | null>(null);
  // Arrastar e soltar: qual cartão está sendo arrastado e sobre qual ele está.
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [openAt, lightbox] = useAdminLightbox(
    works.map((work, i) => ({
      src: work.src,
      kind: work.kind,
      poster: work.poster,
      alt: work.alt,
      caption: [`${String(i + 1).padStart(2, "0")} · ${work.title || "Sem título"}`, work.category, work.hidden ? "oculto" : ""],
    })),
  );

  /** Tira o cartão arrastado do lugar e o põe na posição do cartão alvo. */
  function drop(targetId: string) {
    setOverId(null);
    if (!dragId || dragId === targetId) return;
    const from = works.findIndex((w) => w.id === dragId);
    const to = works.findIndex((w) => w.id === targetId);
    const next = [...works];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  }
  const inputRef = useRef<HTMLInputElement>(null);

  function update(id: string, patch: Partial<ArtEntry>) {
    onChange(works.map((w) => (w.id === id ? { ...w, ...patch } : w)));
  }

  async function addFiles(files: FileList | null) {
    if (!files?.length) return;
    const added: ArtEntry[] = [];
    try {
      for (const [index, file] of [...files].entries()) {
        const { url, kind } = await uploadMedia(file, (p) =>
          setBusy(`Enviando ${index + 1} de ${files.length}: ${Math.round(p)}%`),
        );
        added.push({
          id: newId(),
          src: url,
          kind,
          category: kind === "video" ? "Video Art" : "Digital Art",
          alt: "",
          title: "",
          size: "small",
        });
      }
    } catch (error) {
      alert(error instanceof Error ? error.message : "Falha no envio");
    } finally {
      setBusy(null);
      if (added.length) onChange([...added, ...works]);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <section>
      <div className={styles.row}>
        <h2 className={styles.sectionTitle}>
          Art · {works.length} trabalhos
          {works.some((w) => w.hidden) ? ` (${works.filter((w) => w.hidden).length} ocultos)` : ""}
        </h2>
        <span className={styles.inline}>
          <button type="button" className={styles.ghost} onClick={() => onChange(interleave(works))}>
            Intercalar categorias
          </button>
          <BankButton
            accept="image/*,video/*"
            multiple
            label="+ Escolher do banco"
            exclude={works.map((w) => w.src)}
            onPick={(items) =>
              onChange([
                ...items.map((item) => ({
                  id: newId(),
                  src: item.src,
                  kind: item.kind,
                  category: (item.kind === "video" ? "Video Art" : "Digital Art") as ArtEntry["category"],
                  alt: item.alt,
                  title: "",
                  size: "small" as const,
                })),
                ...works,
              ])
            }
          />
          <label className={styles.primary}>
            {busy ?? "+ Enviar imagens e vídeos"}
            <input
              ref={inputRef}
              type="file"
              accept="image/*,video/*"
              multiple
              hidden
              disabled={Boolean(busy)}
              onChange={(e) => addFiles(e.target.files)}
            />
          </label>
        </span>
      </div>
      <div className={styles.artToolbar}>
        <div className={styles.tabs} role="group" aria-label="Filtrar por categoria">
          {[null, ...artCategories].map((c) => (
            <button
              key={c ?? "all"}
              type="button"
              className={styles.chip}
              aria-pressed={filter === c}
              onClick={() => setFilter(c)}
            >
              {c ?? "Todas"} <span className={styles.muted}>{c ? works.filter((w) => w.category === c).length : works.length}</span>
            </button>
          ))}
        </div>
        <p className={styles.muted}>O número é a posição no mosaico. Arraste pela imagem para reordenar (ou use ← →).</p>
      </div>
      <ul role="list" className={styles.cards}>
        {works.map((work, index) =>
          filter && work.category !== filter ? null : (
            <li
              key={work.id}
              className={styles.cardItem}
              data-hidden={work.hidden || undefined}
              data-dragging={dragId === work.id || undefined}
              data-over={(overId === work.id && dragId !== work.id) || undefined}
              onDragOver={(e) => {
                if (!dragId) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                if (overId !== work.id) setOverId(work.id);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) setOverId((id) => (id === work.id ? null : id));
              }}
              onDrop={(e) => {
                e.preventDefault();
                drop(work.id);
              }}
            >
              {/* A miniatura é a alça: arrastar por ela não atrapalha os campos de texto. */}
              <div
                className={styles.thumb}
                draggable
                title="Arraste para reordenar"
                onDragStart={(e) => {
                  setDragId(work.id);
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", work.id);
                  const card = e.currentTarget.closest("li");
                  if (card) e.dataTransfer.setDragImage(card, 40, 30);
                }}
                onDragEnd={() => {
                  setDragId(null);
                  setOverId(null);
                }}
              >
                {work.kind === "video" ? (
                  <VideoThumb src={work.src} poster={work.poster} />
                ) : (
                  <button type="button" className={styles.zoom} onClick={() => openAt(index)} aria-label="Ampliar">
                    <Preview src={work.src} />
                  </button>
                )}
                <span className={styles.badgeNum}>{String(index + 1).padStart(2, "0")}</span>
                <span className={styles.badges}>
                  {work.kind === "video" ? <span className={styles.badge}>Vídeo</span> : null}
                  {work.hidden ? <span className={`${styles.badge} ${styles.badgeOff}`}>Oculto</span> : null}
                </span>
              </div>

              <div className={styles.cardFields}>
                <input
                  className={styles.titleInput}
                  value={work.title}
                  placeholder="Sem título"
                  aria-label="Título"
                  onChange={(e) => update(work.id, { title: e.target.value })}
                />
                <div className={styles.selects}>
                  <select
                    aria-label="Categoria"
                    value={work.category}
                    onChange={(e) => update(work.id, { category: e.target.value as ArtEntry["category"] })}
                  >
                    {artCategories.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                  <select
                    aria-label="Tamanho no mosaico"
                    value={work.size}
                    onChange={(e) => update(work.id, { size: e.target.value as ArtEntry["size"] })}
                  >
                    {SIZES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <details className={styles.more}>
                  <summary>
                    Detalhes
                    {!work.alt ? <span className={styles.warn}> · falta descrição</span> : null}
                    {extraLangs.map((l) =>
                      work.alt && !work.altI18n?.[l]?.trim() ? (
                        <span key={l} className={styles.warn}>
                          {" "}· falta {l.toUpperCase()}
                        </span>
                      ) : null,
                    )}
                    {work.kind === "video" && !work.poster ? <span className={styles.warn}> · sem miniatura</span> : null}
                  </summary>
                  <div className={styles.moreBody}>
                    <LangText
                      label="Descrição (acessibilidade)"
                      lang={lang}
                      pt={work.alt}
                      value={lang === "pt" ? work.alt : work.altI18n?.[lang] ?? ""}
                      onChange={(alt) =>
                        lang === "pt"
                          ? update(work.id, { alt })
                          : update(work.id, { altI18n: { ...work.altI18n, [lang]: alt } })
                      }
                    />
                    {work.kind === "video" ? (
                      <div className={styles.field}>
                        <span>Miniatura do vídeo</span>
                        <div className={styles.posterRow}>
                          {work.poster ? (
                            // eslint-disable-next-line @next/next/no-img-element -- prévia no CMS
                            <img className={styles.posterThumb} src={work.poster} alt="" loading="lazy" />
                          ) : (
                            <span className={styles.posterThumb} />
                          )}
                          <UploadButton
                            accept="image/*"
                            label={work.poster ? "Trocar" : "Enviar"}
                            onUploaded={([file]) => update(work.id, { poster: file.url })}
                          />
                          {work.poster ? (
                            <button type="button" className={styles.ghost} onClick={() => update(work.id, { poster: "" })}>
                              Limpar
                            </button>
                          ) : null}
                        </div>
                      </div>
                    ) : null}
                  </div>
                </details>
              </div>

              <div className={styles.cardFooter}>
                <span className={styles.inline}>
                  <button
                    type="button"
                    className={styles.icon}
                    disabled={index === 0}
                    onClick={() => onChange(move(works, index, -1))}
                    aria-label="Mover para antes"
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    className={styles.icon}
                    disabled={index === works.length - 1}
                    onClick={() => onChange(move(works, index, 1))}
                    aria-label="Mover para depois"
                  >
                    →
                  </button>
                </span>
                <span className={styles.inline}>
                  <button
                    type="button"
                    className={styles.ghost}
                    aria-pressed={Boolean(work.hidden)}
                    onClick={() => update(work.id, { hidden: !work.hidden })}
                  >
                    {work.hidden ? "Mostrar" : "Ocultar"}
                  </button>
                  <button
                    type="button"
                    className={styles.danger}
                    onClick={() => confirm("Tirar este trabalho da página Art?") && onChange(works.filter((w) => w.id !== work.id))}
                  >
                    Remover
                  </button>
                </span>
              </div>
            </li>
          ),
        )}
      </ul>
      {lightbox}
    </section>
  );
}

/* ---------- Loja ---------- */

function StoreEditor({
  store,
  onChange,
  shops,
  onShops,
}: {
  store: StoreContent;
  onChange: (s: StoreContent) => void;
  shops: Record<string, TypefaceShop>;
  onShops: (shops: Record<string, TypefaceShop>) => void;
}) {
  const valid = safeHttpsUrl(store.url);
  return (
    <section className={styles.form}>
      <h2 className={styles.sectionTitle}>Loja</h2>
      <p className={styles.muted}>
        O botão “Loja” do menu, o link do rodapé, o convite da Home e o endereço curto <code>/loja</code> levam para
        este link. Quando a loja mudar de domínio, troque aqui e salve: o site todo passa a usar o novo endereço.
      </p>
      <TextField label="Endereço da loja (https://…)" type="url" value={store.url} onChange={(url) => onChange({ ...store, url })} />
      {store.url && !valid ? <p className={styles.warn}>O endereço precisa começar com https://</p> : null}
      {valid ? (
        <p className={styles.muted}>
          <a href={valid} target="_blank" rel="noopener noreferrer">
            Abrir a loja ↗
          </a>
        </p>
      ) : null}
      <label className={styles.check}>
        <input type="checkbox" checked={store.enabled} onChange={(e) => onChange({ ...store, enabled: e.target.checked })} />
        <span>Mostrar a loja no site</span>
      </label>

      <h2 className={styles.sectionTitle}>Fontes (Gumroad)</h2>
      <p className={styles.muted}>
        O botão “Baixar a fonte” da página de cada fonte leva para o produto no Gumroad. Sem link, o botão mostra “Em
        breve no Gumroad”. O preço aparece ao lado do botão (ex.: US$ 19).
      </p>
      {typefaces.map((typeface) => {
        const shop = shops[typeface.slug] ?? { url: typeface.buyUrl, price: typeface.price };
        const set = (patch: Partial<TypefaceShop>) => onShops({ ...shops, [typeface.slug]: { ...shop, ...patch } });
        const link = safeHttpsUrl(shop.url);
        return (
          <div key={typeface.slug} className={styles.form}>
            <TextField
              label={`${typeface.name}: link do produto no Gumroad (https://…)`}
              type="url"
              value={shop.url}
              onChange={(url) => set({ url })}
            />
            {shop.url && !link ? <p className={styles.warn}>O endereço precisa começar com https://</p> : null}
            <TextField label={`${typeface.name}: preço mostrado no botão`} value={shop.price} onChange={(price) => set({ price })} />
            <p className={styles.muted}>
              <a href={`/art/fontes/${typeface.slug}`} target="_blank" rel="noopener noreferrer">
                Ver a página da fonte ↗
              </a>
            </p>
          </div>
        );
      })}
    </section>
  );
}

/* ---------- Fonte ---------- */

function FontEditor({ font, onChange }: { font: FontContent; onChange: (f: FontContent) => void }) {
  const valid = safeKitUrl(font.kitUrl);
  return (
    <section className={styles.form}>
      <h2 className={styles.sectionTitle}>Fonte (Adobe Fonts)</h2>
      <p className={styles.muted}>
        A Acumin Variable vem de um Web Project do Adobe Fonts. Em fonts.adobe.com, abra o projeto, copie o link de
        incorporação (<code>https://use.typekit.net/xxxxxxx.css</code>) e o nome do <code>font-family</code>. No projeto,
        libere os domínios do site (olhonegro.vercel.app e o domínio próprio, se houver). Sem link, o site usa uma
        fonte provisória parecida.
      </p>
      <TextField label="Link do Web Project" type="url" value={font.kitUrl} onChange={(kitUrl) => onChange({ ...font, kitUrl })} />
      {font.kitUrl && !valid ? <p className={styles.warn}>O link precisa ser do tipo https://use.typekit.net/xxxxxxx.css</p> : null}
      <TextField label="Nome da fonte (font-family)" value={font.family} onChange={(family) => onChange({ ...font, family })} />
    </section>
  );
}

/* ---------- Contato ---------- */

function ContactEditor({ contact, onChange }: { contact: ContactContent; onChange: (c: ContactContent) => void }) {
  const set = (patch: Partial<ContactContent>) => onChange({ ...contact, ...patch });
  return (
    <section className={styles.form}>
      <h2 className={styles.sectionTitle}>Contato</h2>
      <TextField label="E-mail" type="email" value={contact.email} onChange={(email) => set({ email })} />
      <div className={styles.grid2}>
        <TextField label="Telefone (como aparece)" value={contact.phoneDisplay} onChange={(phoneDisplay) => set({ phoneDisplay })} />
        <TextField label="Link do WhatsApp (https://wa.me/55…)" value={contact.whatsapp} onChange={(whatsapp) => set({ whatsapp })} />
        <TextField label="Instagram (@usuário)" value={contact.instagramHandle} onChange={(instagramHandle) => set({ instagramHandle })} />
        <TextField label="Link do Instagram" value={contact.instagramUrl} onChange={(instagramUrl) => set({ instagramUrl })} />
      </div>
      <fieldset className={styles.fieldset}>
        <legend>Outros canais (Vimeo, YouTube, LinkedIn…)</legend>
        {contact.others.map((channel, index) => (
          <div key={index} className={styles.inline}>
            <input
              placeholder="Nome"
              value={channel.label}
              onChange={(e) => set({ others: contact.others.map((c, i) => (i === index ? { ...c, label: e.target.value } : c)) })}
            />
            <input
              placeholder="https://…"
              value={channel.url}
              onChange={(e) => set({ others: contact.others.map((c, i) => (i === index ? { ...c, url: e.target.value } : c)) })}
            />
            <button type="button" className={styles.danger} onClick={() => set({ others: contact.others.filter((_, i) => i !== index) })}>
              ×
            </button>
          </div>
        ))}
        <button type="button" className={styles.ghost} onClick={() => set({ others: [...contact.others, { label: "", url: "" }] })}>
          + Canal
        </button>
      </fieldset>
    </section>
  );
}

/* ---------- Campos ---------- */

function TextField({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
}) {
  return (
    <label className={styles.field}>
      <span>{label}</span>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

/** Campo de texto que edita o português ou a tradução, mostrando o original como referência. */
function LangText({
  label,
  lang,
  pt,
  value,
  onChange,
  rows,
}: {
  label: string;
  lang: EditLang;
  pt: string;
  value: string;
  onChange: (value: string) => void;
  /** Com rows, vira caixa de texto de várias linhas. */
  rows?: number;
}) {
  const missing = lang !== "pt" && pt.trim() && !value.trim();
  return (
    <label className={styles.field} data-missing={missing || undefined}>
      <span>
        {label}
        {lang !== "pt" ? <span className={styles.langTag}>{lang.toUpperCase()}</span> : null}
      </span>
      {rows ? (
        <textarea rows={rows} value={value} placeholder={lang !== "pt" ? pt : undefined} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input value={value} placeholder={lang !== "pt" ? pt : undefined} onChange={(e) => onChange(e.target.value)} />
      )}
      {lang !== "pt" && pt.trim() ? (
        rows && pt.length > 160 ? (
          <details className={styles.ref}>
            <summary>Ver o texto em português</summary>
            <p>{pt}</p>
          </details>
        ) : (
          <small className={styles.ref}>PT: {pt}</small>
        )
      ) : null}
    </label>
  );
}

/** Tags separadas por vírgula; mantém o texto enquanto a pessoa digita. */
function TagsField({
  lang,
  pt,
  value,
  onChange,
}: {
  lang: EditLang;
  pt: string[];
  value: string[];
  onChange: (tags: string[]) => void;
}) {
  const [text, setText] = useState(value.join(", "));
  const [lastLang, setLastLang] = useState(lang);
  if (lastLang !== lang) {
    setLastLang(lang);
    setText(value.join(", "));
  }
  return (
    <LangText
      label="Tags (separadas por vírgula)"
      lang={lang}
      pt={pt.join(", ")}
      value={text}
      onChange={(next) => {
        setText(next);
        onChange(next.split(",").map((t) => t.trim()).filter(Boolean));
      }}
    />
  );
}

function Preview({ src, poster }: { src: string; poster?: string }) {
  if (!src) return <div className={styles.preview} />;
  if (isVideoUrl(src))
    return <video className={styles.preview} src={src} poster={poster} muted loop playsInline preload={poster ? "none" : "metadata"} />;
  // eslint-disable-next-line @next/next/no-img-element -- prévia no CMS
  return <img className={styles.preview} src={src} alt="" loading="lazy" />;
}

/**
 * Vídeo do cartão: um clique toca/pausa ali mesmo, pequeno; o botão do
 * canto abre em tela cheia (com controles e som).
 */
function VideoThumb({ src, poster }: { src: string; poster?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  // Ao sair da tela cheia, volta a ser a miniatura sem controles.
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const onChange = () => {
      if (!document.fullscreenElement) video.controls = false;
    };
    video.addEventListener("fullscreenchange", onChange);
    return () => video.removeEventListener("fullscreenchange", onChange);
  }, []);

  function toggle() {
    const video = ref.current;
    if (!video) return;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  }

  function expand() {
    const video = ref.current;
    if (!video) return;
    video.controls = true;
    video.play().catch(() => {});
    video.requestFullscreen?.().catch(() => {});
  }

  return (
    <>
      <video
        ref={ref}
        className={styles.preview}
        src={src}
        poster={poster}
        muted
        loop
        playsInline
        preload={poster ? "none" : "metadata"}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onClick={toggle}
      />
      <button
        type="button"
        className={`${styles.thumbBtn} ${styles.playBtn}`}
        data-playing={playing || undefined}
        aria-label={playing ? "Pausar" : "Tocar"}
        onClick={toggle}
      >
        {playing ? "❚❚" : "▶"}
      </button>
      <button type="button" className={`${styles.thumbBtn} ${styles.expandBtn}`} aria-label="Tela cheia" onClick={expand}>
        ⤢
      </button>
    </>
  );
}

function UploadButton({
  accept,
  multiple = false,
  label,
  onUploaded,
}: {
  accept: string;
  multiple?: boolean;
  label: string;
  onUploaded: (files: { url: string; kind: "image" | "video"; name: string }[]) => void;
}) {
  const [progress, setProgress] = useState<string | null>(null);

  async function handle(input: HTMLInputElement) {
    const files = [...(input.files ?? [])];
    if (!files.length) return;
    const done: { url: string; kind: "image" | "video"; name: string }[] = [];
    try {
      for (const [index, file] of files.entries()) {
        const result = await uploadMedia(file, (p) =>
          setProgress(files.length > 1 ? `${index + 1}/${files.length} · ${Math.round(p)}%` : `${Math.round(p)}%`),
        );
        done.push({ ...result, name: file.name });
      }
    } catch (error) {
      alert(error instanceof Error ? error.message : "Falha no envio");
    } finally {
      setProgress(null);
      input.value = "";
      if (done.length) onUploaded(done);
    }
  }

  return (
    <label className={styles.ghost} aria-busy={Boolean(progress)}>
      {progress ? `Enviando ${progress}` : label}
      <input type="file" accept={accept} multiple={multiple} hidden disabled={Boolean(progress)} onChange={(e) => handle(e.currentTarget)} />
    </label>
  );
}

function MediaField({
  label,
  value,
  accept,
  onChange,
}: {
  label: string;
  value: string;
  accept: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className={styles.field}>
      <span>{label}</span>
      <div className={styles.media}>
        <Preview src={value} />
        <div className={styles.mediaControls}>
          <input value={value} placeholder="Link do arquivo" onChange={(e) => onChange(e.target.value)} />
          <span className={styles.inline}>
            <UploadButton accept={accept} label="Enviar do computador" onUploaded={([file]) => onChange(file.url)} />
            <BankButton accept={accept} exclude={value ? [value] : []} onPick={([item]) => onChange(item.src)} />
            {value ? (
              <button type="button" className={styles.ghost} onClick={() => onChange("")}>
                Limpar
              </button>
            ) : null}
          </span>
        </div>
      </div>
    </div>
  );
}

function PhotosField({
  lang,
  photos,
  onChange,
}: {
  lang: EditLang;
  photos: Photo[];
  onChange: (photos: Photo[]) => void;
}) {
  const [openAt, lightbox] = useAdminLightbox(
    photos.map((photo, i) => ({
      src: photo.src,
      kind: isVideoUrl(photo.src) ? "video" : "image",
      alt: photo.alt,
      caption: [photo.alt || `Foto ${i + 1}`, photo.hidden ? "oculta no site" : ""],
    })),
  );
  return (
    <fieldset className={styles.fieldset}>
      <legend>Fotos ({photos.length})</legend>
      <ul role="list" className={styles.photos}>
        {photos.map((photo, index) => (
          <li key={`${photo.src}-${index}`} className={styles.photo} data-hidden={photo.hidden || undefined}>
            <button type="button" className={styles.zoom} onClick={() => openAt(index)} aria-label={`Ampliar foto ${index + 1}`}>
              <Preview src={photo.src} />
            </button>
            {lang === "pt" ? (
              <input
                placeholder="Descrição da foto"
                value={photo.alt}
                onChange={(e) => onChange(photos.map((p, i) => (i === index ? { ...p, alt: e.target.value } : p)))}
              />
            ) : (
              <input
                placeholder={photo.alt || "Descrição da foto"}
                title={photo.alt ? `PT: ${photo.alt}` : undefined}
                aria-label={`Descrição da foto (${lang.toUpperCase()})`}
                data-missing={(photo.alt && !photo.altI18n?.[lang]) || undefined}
                value={photo.altI18n?.[lang] ?? ""}
                onChange={(e) =>
                  onChange(photos.map((p, i) => (i === index ? { ...p, altI18n: { ...p.altI18n, [lang]: e.target.value } } : p)))
                }
              />
            )}
            <span className={styles.inline}>
              <button type="button" className={styles.ghost} onClick={() => onChange(move(photos, index, -1))} aria-label="Antes">
                ←
              </button>
              <button type="button" className={styles.ghost} onClick={() => onChange(move(photos, index, 1))} aria-label="Depois">
                →
              </button>
              <button
                type="button"
                className={styles.ghost}
                aria-pressed={Boolean(photo.hidden)}
                onClick={() => onChange(photos.map((p, i) => (i === index ? { ...p, hidden: !p.hidden } : p)))}
              >
                {photo.hidden ? "Mostrar" : "Ocultar"}
              </button>
              <button type="button" className={styles.danger} onClick={() => onChange(photos.filter((_, i) => i !== index))}>
                ×
              </button>
            </span>
          </li>
        ))}
      </ul>
      <span className={styles.inline}>
        <UploadButton
          accept="image/*"
          multiple
          label="+ Enviar do computador"
          onUploaded={(files) => onChange([...photos, ...files.map((f) => ({ src: f.url, alt: "" }))])}
        />
        <BankButton
          accept="image/*"
          multiple
          label="+ Escolher do banco"
          exclude={photos.map((p) => p.src)}
          onPick={(items) => onChange([...photos, ...items.map((item) => ({ src: item.src, alt: item.alt }))])}
        />
      </span>
      {lightbox}
    </fieldset>
  );
}

function LinksField({
  label,
  links,
  uploadAccept,
  onChange,
}: {
  label: string;
  links: string[];
  uploadAccept?: string;
  onChange: (links: string[]) => void;
}) {
  return (
    <fieldset className={styles.fieldset}>
      <legend>{label}</legend>
      {links.map((link, index) => (
        <div key={index} className={styles.inline}>
          <input value={link} placeholder="https://…" onChange={(e) => onChange(links.map((l, i) => (i === index ? e.target.value : l)))} />
          <button type="button" className={styles.ghost} onClick={() => onChange(move(links, index, -1))} aria-label="Subir">
            ↑
          </button>
          <button type="button" className={styles.danger} onClick={() => onChange(links.filter((_, i) => i !== index))}>
            ×
          </button>
        </div>
      ))}
      <span className={styles.inline}>
        <button type="button" className={styles.ghost} onClick={() => onChange([...links, ""])}>
          + Link
        </button>
        {uploadAccept ? (
          <UploadButton
            accept={uploadAccept}
            multiple
            label="+ Enviar vídeo do computador"
            onUploaded={(files) => onChange([...links, ...files.map((f) => f.url)])}
          />
        ) : null}
      </span>
    </fieldset>
  );
}
