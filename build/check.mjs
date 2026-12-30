// Theme Check : les règles officielles de Shopify, lancées sur le dossier theme/.
// Utilisé en local (npm run check) et par l'action GitHub sur chaque pull request.
// Sort avec le code 1 s'il y a au moins une erreur (les avertissements n'arrêtent rien).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { themeCheckRun } from '@shopify/theme-check-node';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'theme');
const LEVEL = ['erreur', 'avertissement', 'info'];

const { offenses = [] } = await themeCheckRun(root, undefined, () => {});
for (const o of offenses) {
  const file = o.uri.split('/theme/').pop();
  const line = (o.start && typeof o.start.line === 'number' ? o.start.line : 0) + 1;
  console.log(`${LEVEL[o.severity] || o.severity}  ${o.check}  ${file}:${line}  ${o.message}`);
}
const errors = offenses.filter((o) => o.severity === 0).length;
console.log(`Theme Check : ${offenses.length} remarque(s), dont ${errors} erreur(s).`);

// Règle de Shopify que Theme Check ne vérifie pas : la valeur par défaut d'un réglage « url » ne peut être
// que « / », « /collections » ou « /collections/all ». Sinon, Shopify refuse le fichier à la synchronisation
// (le 30 déc. 2026, config/settings_schema.json n'arrivait pas dans le thème pour cette raison).
const URL_DEFAULTS = new Set(['/', '/collections', '/collections/all']);
const badUrls = [];
const scan = (settings = [], where) => {
  for (const s of settings) if (s && s.type === 'url' && 'default' in s && !URL_DEFAULTS.has(s.default)) badUrls.push(`${where} : réglage « ${s.id} »`);
};
for (const group of JSON.parse(fs.readFileSync(path.join(root, 'config', 'settings_schema.json'), 'utf8'))) scan(group.settings, 'config/settings_schema.json');
for (const file of fs.readdirSync(path.join(root, 'sections')).filter((f) => f.endsWith('.liquid'))) {
  const m = fs.readFileSync(path.join(root, 'sections', file), 'utf8').match(/\{%-?\s*schema\s*-?%\}([\s\S]*?)\{%-?\s*endschema\s*-?%\}/);
  if (!m) continue;
  const schema = JSON.parse(m[1]);
  scan(schema.settings, `sections/${file}`);
  for (const b of schema.blocks || []) scan(b.settings, `sections/${file} (bloc ${b.type})`);
}
for (const b of badUrls) console.log(`erreur  UrlDefault  ${b} : la valeur par défaut d'un réglage url doit être /, /collections ou /collections/all`);
console.log(`Réglages url : ${badUrls.length} erreur(s).`);
process.exit(errors || badUrls.length ? 1 : 0);
