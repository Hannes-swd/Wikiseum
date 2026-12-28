// Konto: Anmeldung per E-Mail über Clerk. Ohne Anmeldung ist man Gast.
// Der öffentliche Clerk-Schlüssel kommt von /api/config (auf Vercel aus den Umgebungsvariablen).

import { getLang } from './i18n.js';

let clerk = null;
// Clerk-Texte passend zur Sprache der Seite
const CLERK_LOCALES = { de: 'deDE', en: 'enUS', fr: 'frFR', es: 'esES', it: 'itIT', nl: 'nlNL' };
let locales = null;
async function clerkLocalization(lang) {
  try { locales ||= await import('https://cdn.jsdelivr.net/npm/@clerk/localizations@4/+esm'); } catch { return undefined; }
  return locales[CLERK_LOCALES[lang]] || undefined;
}

function frontendApi(pk) {
  // pk_test_<base64("xyz.clerk.accounts.dev$")>
  try { return atob(pk.split('_').slice(2).join('_')).replace(/\$$/, ''); } catch { return null; }
}

function loadScript(src, pk = null) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.crossOrigin = 'anonymous';
    if (pk) s.setAttribute('data-clerk-publishable-key', pk);
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

/**
 * @param {object} o
 * @param {() => string} o.getName      aktueller Anzeigename (Gast)
 * @param {(name: string) => void} o.setName  Namen übernehmen (z. B. aus dem Konto)
 * @param {(info: {signedIn: boolean}) => void} o.onChange
 */
export async function initAccount({ getName, setName, onChange }) {
  let pk = null;
  try {
    const cfg = await fetch('/api/config', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : {}));
    pk = cfg.clerkPublishableKey || null;
  } catch { pk = null; }
  const host = pk && frontendApi(pk);
  if (!host) return { available: false };

  // Clerk Core 3: clerk-js@6 (Logik) und @clerk/ui@1 (Anmeldefenster) sind getrennte Pakete
  await Promise.all([
    loadScript(`https://${host}/npm/@clerk/clerk-js@6/dist/clerk.browser.js`, pk),
    loadScript(`https://${host}/npm/@clerk/ui@1/dist/ui.browser.js`),
  ]);
  clerk = window.Clerk;
  const localization = await clerkLocalization(getLang());
  await clerk.load({ localization, ui: { ClerkUI: window.__internal_ClerkUICtor } });

  const sync = async () => {
    const u = clerk.user;
    if (u) {
      const stored = u.unsafeMetadata?.displayName;
      if (stored) setName(stored);
      else await u.update({ unsafeMetadata: { ...u.unsafeMetadata, displayName: getName() } }).catch(() => {});
    }
    onChange({ signedIn: !!u });
  };
  clerk.addListener(() => { sync(); });
  // Auf einem anderen Gerät geändert? Beim Zurückkehren zur Seite den Namen neu holen.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && clerk.user) clerk.user.reload().then(sync).catch(() => {});
  });
  await sync();

  return {
    available: true,
    signedIn: () => !!clerk.user,
    // Sprache des Anmeldefensters wechseln
    async setLanguage(lang) {
      const localization = await clerkLocalization(lang);
      const update = clerk.__internal_updateProps || clerk.__unstable__updateProps;
      try { await update?.call(clerk, { options: { localization } }); } catch {}
    },
    // kurzlebiges Sitzungs-Token für den Server (Bestenliste, Wettlauf zu zweit)
    getToken: () => clerk.session?.getToken() ?? Promise.resolve(null),
    signIn: () => clerk.openSignIn({}),
    openProfile: () => {
      if (!clerk.user) return;
      clerk.openUserProfile({
        appearance: {
          elements: {
            profileSection__profile: { display: 'none' },
            avatarBox: { display: 'none' },
            userPreview: { display: 'none' },
          },
        },
      });
    },
    signOut: () => clerk.signOut(),
    // Name im Konto speichern (nur wenn angemeldet)
    saveName: (name) => {
      const u = clerk.user;
      if (u) u.update({ unsafeMetadata: { ...u.unsafeMetadata, displayName: name } }).catch(() => {});
    },
  };
}
