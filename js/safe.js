// Jugendschutz: Artikel, Links und Bilder zu Sexualität, Pornografie usw. werden im Wikiseum ausgeblendet.
// Wird im Browser und auf dem Server (Streckengenerator) benutzt, daher ohne Browser-Abhängigkeiten.

// Titel und Dateinamen (alle sechs Sprachen). Wortanfänge, damit z. B. „Sussex“, „Uranus“ oder „Nudel“ nicht treffen.
const WORDS = [
  // Geschlechtsorgane
  'penis', 'penes', 'phallus', 'vagina', 'vaginal', 'vulva', 'klitoris', 'clitoris', 'clítoris', 'clitoride',
  'hoden\\b', 'hodensack', 'testikel', 'testicle', 'testicul', 'testículo', 'skrotum', 'scrotum', 'escroto', 'scroto',
  'schamlipp', 'schamhaar', 'labia', 'labium', 'anus\\b', 'genital', 'geschlechtsorgan', 'geschlechtsteil', 'geslachtsdeel',
  'geslachtsorgaan', 'organes? génita', 'órganos? genital', 'vorhaut', 'foreskin', 'prepuzio', 'prépuce', 'prepucio',
  'glans penis', 'perineum', 'damm \\(anatomie', 'brustwarze', 'nipple',
  // Sex und Praktiken
  'sex\\b', 'sexe\\b', 'sexo\\b', 'sesso\\b', 'seks\\b', 'sexual', 'sexuel', 'sessual', 'seksu', 'geschlechtsverkehr', 'geschlechtsakt', 'liebesakt',
  'beischlaf', 'koitus', 'coitus', 'coito', 'coït', 'intercourse', 'orgasm', 'orgasme', 'orgasmo', 'masturb', 'onanie', 'selbstbefriedigung',
  'ejakul', 'ejacul', 'eyacul', 'eiacul', 'erektion', 'erection', 'erección', 'erezione', 'érection', 'fellatio', 'cunnilingus',
  'anilingus', 'oralverkehr', 'analverkehr', 'oral sex', 'anal sex', 'sexo oral', 'sexo anal', 'pegging', 'bukkake', 'deepthroat',
  'gangbang', 'threesome', 'dreier \\(sex', 'swinger', 'kamasutra', 'kama sutra', 'missionarsstellung', 'missionary position',
  'stellung \\(sex', 'sexual position', 'sexstellung', 'dildo', 'vibrator', 'sexspielzeug', 'sex toy', 'sextoy', 'fleshlight',
  'bdsm', 'sadomaso', 'fetisch', 'fetish', 'fétich', 'feticis', 'bondage', 'domina\\b',
  // Pornografie, Erotik, Prostitution
  'porn', 'pornô', 'erotik', 'erotic', 'érotique', 'erótic', 'erotis', 'hentai', 'xxx', 'onlyfans', 'rule 34', 'camgirl',
  'striptease', 'stripper', 'stripclub', 'prostitu', 'bordell', 'brothel', 'burdel', 'bordel', 'bordello', 'escort service',
  'callgirl', 'zuhälter', 'pimp\\b', 'nackt', 'nacktheit', 'nude\\b', 'nudes\\b', 'nudit', 'nudis', 'naakt', 'naked', 'desnud',
  'nuda\\b', 'topless', 'oben ohne', 'fkk', 'freikörperkultur',
  // Sexuelle Gewalt
  'vergewaltig', 'rape\\b', 'raped\\b', 'viol \\(', 'violación', 'stupro', 'verkrachting', 'inzest', 'incest', 'incesto', 'inceste',
  'pädophil', 'paedophil', 'pedofil', 'pedophil', 'pédophil', 'kinderpornogra', 'child sexual', 'sexueller missbrauch', 'kindesmissbrauch', 'bordeel',
];
const TITLE_RE = new RegExp('(^|[^\\p{L}])(' + WORDS.join('|') + ')', 'iu');

// Kategorien der Wikipedia-Artikel (fängt auch Artikel mit harmlosem Titel, z. B. einzelne Praktiken)
const CAT_RE = /sexualit|sexualpraktik|sexualverhalten|sexualorgan|geschlechtsorgan|pornogra|erotik|erotic|prostitution|sexual act|sexual practic|sex organ|human sexuality|sexual health|sexology|sexologie|pratique sexuelle|pratiques sexuelles|organe génital|práctica sexual|prácticas sexuales|órgano sexual|sexualidad|pratiche sessuali|sessualità|organi genitali|seksualiteit|seksuele handeling|geslachtsorga|bdsm|fetisch|fetish|paraphil|nudity|nacktheit|nudité|desnudez|nudità|naaktheid|sexual violence|sexuelle gewalt|sexueller missbrauch|violence sexuelle|violencia sexual|violenza sessuale|seksueel geweld/i;

export function isBlockedTitle(title) {
  if (!title) return false;
  return TITLE_RE.test(String(title).replace(/_/g, ' '));
}

export function isBlockedCategory(cat) {
  return CAT_RE.test(String(cat || '').replace(/_/g, ' '));
}

// Bild-Dateiname aus der URL holen und prüfen
// Bilder: zusätzlich Körperdarstellungen und Aktbilder (z. B. Anatomie-Tafeln mit nackten Figuren)
const IMG_RE = /(^|[^\p{L}])(human body|human anatomy|anatomy of the human|menschlicher körper|körper des menschen|anatomie|anatomy|akt\b|aktbild|aktmalerei|aktfoto|birth of venus|geburt der venus|nascita di venere|venus (von|of|de|di|van) |nu\b|nue\b|desnudo|nudo artistico|nudo femminile|naaktmodel|bather|badende|baigneuse)/iu;

export function isBlockedImage(src) {
  if (!src) return false;
  let name = String(src);
  try { name = decodeURIComponent(name); } catch { /* ungültige Kodierung: Rohtext prüfen */ }
  name = name.split('/').pop().replace(/^\d+px-/, '').replace(/\.[a-z0-9]+$/i, '').replace(/[_\-.]+/g, ' ');
  return TITLE_RE.test(name) || IMG_RE.test(name);
}
