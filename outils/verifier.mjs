// Vérifie les promesses du site, sans aucun paquet :  node outils/verifier.mjs [dossier des textes légaux]
//  1. CNAME contient factopex.com.
//  2. Rien ne se charge d'un autre site ; aucun témoin (cookie), aucun stockage, aucun appel réseau dans le code.
//  3. Les textes légaux sont ceux de docs/legal, mot pour mot (seulement si le dossier est là : ../docs/legal par défaut).
//  4. La page anglaise a la même structure que la page française.
//  5. Le pied de page a tout ce qu'il faut.
// Ce fichier ne sert pas au site : c'est un outil. Le site marche tel quel, sans étape de construction.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const LEGAL = process.argv[2] || join(ROOT, '..', 'docs', 'legal');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const errors = [];
const notes = [];
const fail = (m) => errors.push(m);

function walk(dir, out = []) {
  for (const f of readdirSync(dir)) {
    if (f === '.git' || f === 'outils') continue;
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p, out); else out.push(relative(ROOT, p));
  }
  return out;
}
const files = walk(ROOT);
const htmls = files.filter((f) => f.endsWith('.html'));

// 1. CNAME
if (!existsSync(join(ROOT, 'CNAME')) || read('CNAME').trim() !== 'factopex.com') fail('CNAME : doit contenir factopex.com');

// 2. Rien d'ailleurs, aucun suivi
const local = (u) => !/^(?:[a-z]+:)?\/\//i.test(u) || u.startsWith('data:');
const OWN = 'https://factopex.com/';
const LINKS_OK = [OWN, 'https://www.revenuecat.com/privacy'];
for (const f of htmls) {
  const s = read(f);
  for (const m of s.matchAll(/<(script|img|iframe|source|video|audio|embed|object|track|input)\b[^>]*?\s(?:src|data|srcset|poster)="([^"]*)"/gi)) if (!local(m[2])) fail(`${f} : <${m[1]}> chargé d'un autre site (${m[2]})`);
  for (const m of s.matchAll(/<link\b[^>]*>/gi)) {
    const rel = (/\brel="([^"]*)"/i.exec(m[0]) || [])[1] || '';
    const href = (/\bhref="([^"]*)"/i.exec(m[0]) || [])[1] || '';
    if (/canonical|alternate/.test(rel)) { if (!href.startsWith(OWN)) fail(`${f} : lien ${rel} hors de factopex.com (${href})`); } else if (!local(href)) fail(`${f} : <link rel="${rel}"> chargé d'un autre site (${href})`);
  }
  for (const m of s.matchAll(/<a\b[^>]*?\shref="([^"]*)"/gi)) if (/^https?:/i.test(m[1]) && !LINKS_OK.some((u) => m[1].startsWith(u))) fail(`${f} : lien vers un site non prévu (${m[1]})`);
  for (const m of s.matchAll(/<meta\b[^>]*property="og:(?:url|image)"[^>]*content="([^"]*)"/gi)) if (!m[1].startsWith(OWN)) fail(`${f} : og hors de factopex.com (${m[1]})`);
  if (/<form\b/i.test(s)) fail(`${f} : un formulaire (le site ne recueille rien)`);
  for (const m of s.matchAll(/<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)) if (m[1].trim() !== "document.documentElement.classList.add('js')") fail(`${f} : script écrit dans la page (seul le petit script de départ est permis)`);
}
for (const f of files.filter((x) => x.endsWith('.css'))) {
  const s = read(f);
  if (/@import/i.test(s)) fail(`${f} : @import`);
  for (const m of s.matchAll(/url\(\s*["']?([^"')]+)/gi)) if (!local(m[1])) fail(`${f} : url() d'un autre site (${m[1]})`);
}
const TRACK = /document\.cookie|localStorage|sessionStorage|indexedDB|\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|navigator\.(?:geolocation|userAgent)|gtag|analytics|import\s*\(/;
for (const f of files.filter((x) => x.endsWith('.js'))) {
  const code = read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const m = TRACK.exec(code);
  if (m) fail(`${f} : « ${m[0]} » (aucun suivi, aucun stockage, aucun appel réseau)`);
}

// 3. Les textes légaux, mot pour mot
const words = (t) => t.replace(/ |&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const fromMd = (t) => words(t.split('\n').map((l) => l.replace(/^#{1,2} /, '').replace(/^- /, '')).join(' ').replace(/\*\*/g, ''));
const fromHtml = (t) => words(t.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<\/(?:h1|h2|p|li)>/g, ' ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>'));
if (existsSync(LEGAL)) {
  for (const [page, lang, src] of [['conditions', 'fr', 'conditions-fr.md'], ['conditions', 'en', 'conditions-en.md'], ['confidentialite', 'fr', 'confidentialite-fr.md'], ['confidentialite', 'en', 'confidentialite-en.md']]) {
    const html = read(`${page}/index.html`);
    const art = new RegExp(`<article[^>]*id="${lang}"[^>]*>([\\s\\S]*?)</article>`).exec(html);
    if (!art) { fail(`${page} : l'article « ${lang} » manque`); continue; }
    const a = fromHtml(art[1]);
    const b = fromMd(readFileSync(join(LEGAL, src), 'utf8'));
    if (a !== b) {
      let i = 0;
      while (i < a.length && a[i] === b[i]) i++;
      fail(`${page} (${lang}) : le texte diffère de ${src} vers « …${b.slice(Math.max(0, i - 30), i + 40)}… » (site : « …${a.slice(Math.max(0, i - 30), i + 40)}… »)`);
    }
  }
  if (files.some((f) => /avocat/i.test(f)) || htmls.some((f) => /pour-l-avocat/i.test(read(f)))) fail('pour-l-avocat.md ne va jamais sur le site');
} else {
  notes.push(`textes légaux non comparés : ${LEGAL} est absent`);
}

// 4. Même structure en français et en anglais
const shape = (s) => [...s.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<\/?([a-z0-9]+)\b/gi)].map((m) => m[0].toLowerCase());
const fr = shape(read('index.html'));
const en = shape(read('en/index.html'));
if (fr.length !== en.length || fr.some((t, i) => t !== en[i])) {
  const i = fr.findIndex((t, k) => t !== en[k]);
  fail(`la page anglaise n'a pas la même structure que la française (balise n° ${i < 0 ? Math.min(fr.length, en.length) : i} : ${fr[i]} / ${en[i]})`);
}

// 5. Le pied de page
const FOOT = {
  'index.html': ['© 2026 SGyB Apps', 'support@factopex.com', 'conditions/', 'confidentialite/', 'Responsable de la protection des renseignements personnels&nbsp;: le propriétaire de FactOpex — '],
  'en/index.html': ['© 2026 SGyB Apps', 'support@factopex.com', '../conditions/', '../confidentialite/', 'Person in charge of the protection of personal information: the owner of FactOpex — '],
};
for (const [f, needs] of Object.entries(FOOT)) {
  const foot = (/<footer[\s\S]*<\/footer>/.exec(read(f)) || [''])[0];
  for (const n of needs) if (!foot.includes(n)) fail(`${f} : le pied de page n'a pas « ${n} »`);
}

notes.forEach((n) => console.log('note :', n));
if (errors.length) { console.error(errors.map((e) => '✗ ' + e).join('\n')); process.exit(1); }
console.log(`✓ ${htmls.length} pages vérifiées : CNAME, rien d'un autre site, aucun suivi, textes légaux mot pour mot, même structure FR et EN, pied de page.`);
