# Réglages Shopify qui ne passent pas par le thème

Le thème se déploie depuis GitHub. Ces réglages, eux, vivent dans l'administration Shopify : on les fait une fois, à la main.

## 1. Recevoir le fichier d'impression à chaque commande

À chaque ajout au panier, le site crée le PNG du dos (25 cm, 300 ppp, fond transparent) et le joint à la ligne de commande. Le courriel « Nouvelle commande » te donne le lien de téléchargement.

1. **Paramètres > Notifications > Notifications au personnel** : ajoute ton courriel pro (kokoonsportswear@gmail.com) comme destinataire, s'il n'y est pas déjà.
2. Ouvre **Nouvelle commande > Modifier le code**.
3. Objet : `[KOKOON] Commande {{ name }} : fichier(s) d'impression`
4. Corps : remplace tout par [notifications/nouvelle-commande-personnel.liquid](notifications/nouvelle-commande-personnel.liquid), puis **Enregistrer**. « Aperçu » montre le résultat ; « Rétablir les valeurs par défaut » annule tout.

## 2. Confirmation de commande = exemplaire du contrat

La loi demande d'envoyer au client un exemplaire du contrat (Loi sur la protection du consommateur, art. 54.7).

1. **Paramètres > Notifications > Notifications aux clients > Confirmation de commande > Modifier le code**.
2. Colle [notifications/confirmation-commande-ajout.liquid](notifications/confirmation-commande-ajout.liquid) tout à la fin, juste avant `</body>`, puis **Enregistrer**.

## 3. Mode test : un paiement qui ne prélève rien

**Paramètres > Paiements > Moyens de paiement manuels > Créer un moyen de paiement personnalisé**

- Nom : `Commande test (aucun paiement)`
- Renseignements supplémentaires et instructions de paiement : `Mode test : aucun montant n'est prélevé et rien n'est expédié. Cette commande sera annulée.`

À retirer à l'ouverture des ventes.

## 4. Pages légales

**Paramètres > Politiques** : une page par fichier de `dist/legal/` (voir [legal/README.md](../legal/README.md)).

## 5. Avant l'ouverture des ventes

- **Témoins** : **Paramètres > Confidentialité des clients > Bannière de témoins**, activée pour le Canada (Québec compris). Le lien « Témoins » du pied de page apparaît alors tout seul.
- **Caisse** : **Paramètres > Paiement** (caisse) : la case d'abonnement aux courriels doit être **décochée par défaut** (Loi canadienne anti-pourriel).
- **Taxes** : tant que tu n'es pas inscrit à la TPS et à la TVQ, ne perçois aucune taxe (**Paramètres > Taxes et droits**).
- **Livraison** : vérifier les tarifs (**Paramètres > Expédition et livraison**). Un mode « Express » doit vraiment être plus rapide.
- **Adresse de la boutique** : remplacer par l'adresse professionnelle (**Paramètres > Détails de la boutique**). Shopify peut l'afficher, par exemple sur les bordereaux.
- **Sécurité** : validation en deux étapes sur Shopify et sur Gmail.
- **Mode test du thème** : à décocher dans les réglages du thème (fichier `theme/config/settings_data.json`, `"test_mode": false`), en même temps que le vrai délai d'expédition sur la fiche produit.
