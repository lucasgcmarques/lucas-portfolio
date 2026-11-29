import { adminConfigured, googleConfigured, isAdmin, passwordEnabled } from "@/lib/admin-auth";
import { buildSeedContent } from "@/lib/content-seed";
import { blobConfigured, getContentFresh } from "@/lib/content-store";
import { AdminEditor } from "./AdminEditor";
import { LoginForm } from "./LoginForm";
import styles from "./admin.module.css";

// Depende do cookie de login e sempre mostra a versão mais nova do conteúdo.
export const dynamic = "force-dynamic";

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  if (!adminConfigured()) {
    return (
      <main className={styles.center}>
        <div className={styles.card}>
          <h1 className={styles.cardTitle}>CMS</h1>
          <p className={styles.muted}>
            Configure o login com Google (<code>GOOGLE_CLIENT_ID</code>, <code>GOOGLE_CLIENT_SECRET</code>,{" "}
            <code>ADMIN_EMAILS</code> e <code>AUTH_SECRET</code>) ou defina <code>ADMIN_PASSWORD</code>, na Vercel e no{" "}
            <code>.env.local</code>.
          </p>
        </div>
      </main>
    );
  }

  if (!(await isAdmin())) {
    const { erro } = await searchParams;
    return (
      <LoginForm
        google={googleConfigured()}
        password={passwordEnabled()}
        error={typeof erro === "string" ? erro : undefined}
      />
    );
  }

  const saved = await getContentFresh();
  const content = saved ?? (await buildSeedContent());
  return <AdminEditor initial={content} firstSave={!saved} blobReady={blobConfigured()} />;
}
