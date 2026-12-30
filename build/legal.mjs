// Textes légaux : legal/fr/*.md + legal/en/*.md → legal/shopify/*.html (gardés dans le dépôt, prêts à copier)
// Chaque politique Shopify reçoit la version française d'abord (Charte de la langue française, art. 55),
// puis la version anglaise. Les fichiers HTML produits sont ceux qu'on copie dans Shopify
// (Paramètres > Politiques), une politique par fichier.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'legal', 'shopify');

export const POLICIES = [
  { type: 'TERMS_OF_SERVICE', fr: 'conditions-de-vente.md', en: 'terms-of-sale.md' },
  { type: 'REFUND_POLICY', fr: 'retours-et-remboursements.md', en: 'returns-and-refunds.md' },
  { type: 'SHIPPING_POLICY', fr: 'expedition.md', en: 'shipping.md' },
  { type: 'PRIVACY_POLICY', fr: 'confidentialite.md', en: 'privacy.md' },
  { type: 'CONTACT_INFORMATION', fr: 'coordonnees.md', en: 'contact.md' }
];

const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// gras **…** et liens [texte](url), sur du texte déjà échappé
const inline = (s) => escape(s)
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, text, url) => `<a href="${url.replace(/"/g, '&quot;')}">${text}</a>`);

/** Petit convertisseur Markdown : titres, paragraphes, listes à puces et numérotées, gras, liens. */
export function toHtml(md) {
  const out = [];
  let list = null; let para = [];
  const flushPara = () => { if (para.length) { out.push(`<p>${inline(para.join(' '))}</p>`); para = []; } };
  const closeList = () => { if (list) { out.push(`</${list}>`); list = null; } };
  for (const raw of md.split(/\r?\n/)) {
    const line = raw.trimEnd();
    const h = line.match(/^(#{1,3})\s+(.*)$/);
    const ul = line.match(/^-\s+(.*)$/);
    const ol = line.match(/^\d+\.\s+(.*)$/);
    if (h) { flushPara(); closeList(); const level = h[1].length + 1; out.push(`<h${level}>${inline(h[2])}</h${level}>`); }
    else if (ul || ol) {
      flushPara();
      const tag = ul ? 'ul' : 'ol';
      if (list !== tag) { closeList(); out.push(`<${tag}>`); list = tag; }
      out.push(`<li>${inline((ul || ol)[1])}</li>`);
    } else if (!line.trim()) { flushPara(); closeList(); }
    else { closeList(); para.push(line.trim()); }
  }
  flushPara(); closeList();
  return out.join('\n');
}

export function build() {
  fs.mkdirSync(OUT, { recursive: true });
  const report = [];
  for (const p of POLICIES) {
    const fr = fs.readFileSync(path.join(ROOT, 'legal', 'fr', p.fr), 'utf8');
    const en = fs.readFileSync(path.join(ROOT, 'legal', 'en', p.en), 'utf8');
    const html = [
      '<p><a href="#english">English version below</a></p>',
      `<div lang="fr-CA">\n${toHtml(fr)}\n</div>`,
      '<hr>',
      `<div id="english" lang="en">\n${toHtml(en)}\n</div>`
    ].join('\n');
    fs.writeFileSync(path.join(OUT, `${p.type}.html`), html + '\n');
    const todo = (fr.match(/\[[^\]]*à ajouter[^\]]*\]/g) || []).length;
    report.push(`${p.type.padEnd(20)} ${String(html.length).padStart(6)} caractères   à compléter : ${todo}`);
  }
  return report;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(build().join('\n'));
  console.log(`→ ${path.relative(ROOT, OUT)}/`);
}
