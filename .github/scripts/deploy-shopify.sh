#!/usr/bin/env bash
# Pousse le contenu de theme/ (branche main) sur la branche shopify, lue par Shopify.
# Appelé par .github/workflows/deploy-shopify.yml. Testable en local : bash .github/scripts/deploy-shopify.sh
#
# 1. Le thème de main est extrait avec git subtree split (dossiers du thème à la racine).
# 2. Si la branche shopify est un ancêtre de ce thème : simple avance rapide.
# 3. Sinon, la branche shopify a reçu des commits qui ne viennent pas de main (éditeur de thème,
#    ou Shopify qui renvoie ses propres fichiers). On crée un commit par-dessus la branche shopify,
#    avec exactement les fichiers de main : main gagne, rien n'est réécrit, ces commits restent
#    dans l'historique et sont listés dans le résumé.
set -euo pipefail

REMOTE="${REMOTE:-origin}"
BRANCH="${BRANCH:-shopify}"
SUMMARY="${GITHUB_STEP_SUMMARY:-/dev/stdout}"
DEPLOY_PREFIX="Déployer main@"

git config user.name >/dev/null || git config user.name "github-actions[bot]"
git config user.email >/dev/null || git config user.email "41898282+github-actions[bot]@users.noreply.github.com"

main_sha="$(git rev-parse --short HEAD)"
split="$(git subtree split -q --prefix=theme HEAD)"

if ! git fetch --quiet "$REMOTE" "refs/heads/$BRANCH"; then
  git push "$REMOTE" "$split:refs/heads/$BRANCH"
  echo "Thème déployé (nouvelle branche $BRANCH) : $(git rev-parse --short "$split")" >> "$SUMMARY"
  exit 0
fi
live="$(git rev-parse FETCH_HEAD)"

if [ "$(git rev-parse "$live^{tree}")" = "$(git rev-parse "$split^{tree}")" ]; then
  echo "Rien à déployer : la branche $BRANCH a déjà le thème de main@$main_sha." >> "$SUMMARY"
  exit 0
fi

if git merge-base --is-ancestor "$live" "$split"; then
  target="$split"
else
  # Les commits faits du côté de Shopify depuis le dernier déploiement.
  changes=()
  for c in $(git rev-list --first-parent "$live"); do
    if git merge-base --is-ancestor "$c" "$split"; then break; fi
    case "$(git log -1 --format=%s "$c")" in "$DEPLOY_PREFIX"*) break ;; esac
    changes+=("$c")
  done
  if [ "${#changes[@]}" -gt 0 ]; then
    {
      echo "### Changements faits du côté de Shopify, remplacés par la version de main"
      for c in "${changes[@]}"; do
        TZ=UTC git log -1 --format='- **%h** %an, %ad : %s' --date=format-local:'%Y-%m-%d %H:%M UTC' "$c"
        git diff-tree --no-commit-id --name-only -r "$c" | sed 's/^/  - /'
      done
      echo
      echo "Ils restent dans l'historique de la branche $BRANCH. Pour en garder un, rapporte-le dans theme/ sur main."
    } >> "$SUMMARY"
  fi
  msg="${DEPLOY_PREFIX}${main_sha}"
  if [ "${#changes[@]}" -gt 0 ]; then
    msg="$msg : la version de main remplace ${#changes[@]} commit(s) fait(s) du côté de Shopify"
  fi
  target="$(git commit-tree "$split^{tree}" -p "$live" -p "$split" -m "$msg")"
fi

git push "$REMOTE" "$target:refs/heads/$BRANCH"
echo "Thème déployé : $(git rev-parse --short "$target") (main@$main_sha)" >> "$SUMMARY"
