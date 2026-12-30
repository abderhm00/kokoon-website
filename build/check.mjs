// Theme Check : les règles officielles de Shopify, lancées sur le dossier theme/.
// Utilisé en local (npm run check) et par l'action GitHub sur chaque pull request.
// Sort avec le code 1 s'il y a au moins une erreur (les avertissements n'arrêtent rien).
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
process.exit(errors ? 1 : 0);
