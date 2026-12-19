// Konto: Anmeldung per E-Mail über Clerk. Ohne Anmeldung ist man Gast.
// Der öffentliche Clerk-Schlüssel kommt von /api/config (auf Vercel aus den Umgebungsvariablen).

let clerk = null;

function frontendApi(pk) {
  // pk_test_<base64("xyz.clerk.accounts.dev$")>
  try { return atob(pk.split('_').slice(2).join('_')).replace(/\$$/, ''); } catch { return null; }
}

function loadScript(src, pk) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.setAttribute('data-clerk-publishable-key', pk);
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

/**
 * @param {object} o
 * @param {() => string} o.getName      aktueller Anzeigename (Gast)
 * @param {(name: string) => void} o.setName  Namen übernehmen (z. B. aus dem Konto)
 * @param {(info: {signedIn: boolean, email?: string}) => void} o.onChange
 */
export async function initAccount({ getName, setName, onChange }) {
  let pk = null;
  try {
    const cfg = await fetch('/api/config', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : {}));
    pk = cfg.clerkPublishableKey || null;
  } catch { pk = null; }
  const host = pk && frontendApi(pk);
  if (!host) return { available: false };

  await loadScript(`https://${host}/npm/@clerk/clerk-js@5/dist/clerk.browser.js`, pk);
  clerk = window.Clerk;
  let localization;
  try { localization = (await import('https://cdn.jsdelivr.net/npm/@clerk/localizations@3/+esm')).deDE; } catch { localization = undefined; }
  await clerk.load({ localization });

  const sync = async () => {
    const u = clerk.user;
    if (u) {
      const stored = u.unsafeMetadata?.displayName;
      if (stored) setName(stored);
      else await u.update({ unsafeMetadata: { ...u.unsafeMetadata, displayName: getName() } }).catch(() => {});
    }
    onChange({ signedIn: !!u, email: u?.primaryEmailAddress?.emailAddress });
  };
  clerk.addListener(() => { sync(); });
  await sync();

  return {
    available: true,
    signedIn: () => !!clerk.user,
    signIn: () => clerk.openSignIn({}),
    signOut: () => clerk.signOut(),
    // Name im Konto speichern (nur wenn angemeldet)
    saveName: (name) => {
      const u = clerk.user;
      if (u) u.update({ unsafeMetadata: { ...u.unsafeMetadata, displayName: name } }).catch(() => {});
    },
  };
}
