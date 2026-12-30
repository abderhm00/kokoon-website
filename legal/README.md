# Textes légaux de KOKOON

Les pages légales de la boutique, versionnées ici. Chaque modification est datée (« Version du … » en haut de chaque texte) : l'historique Git montre exactement quel texte s'appliquait à quelle date.

| Page Shopify | Français (version de référence) | English |
|---|---|---|
| Conditions d'utilisation (`TERMS_OF_SERVICE`) | [fr/conditions-de-vente.md](fr/conditions-de-vente.md) | [en/terms-of-sale.md](en/terms-of-sale.md) |
| Remboursement (`REFUND_POLICY`) | [fr/retours-et-remboursements.md](fr/retours-et-remboursements.md) | [en/returns-and-refunds.md](en/returns-and-refunds.md) |
| Expédition (`SHIPPING_POLICY`) | [fr/expedition.md](fr/expedition.md) | [en/shipping.md](en/shipping.md) |
| Confidentialité (`PRIVACY_POLICY`) | [fr/confidentialite.md](fr/confidentialite.md) | [en/privacy.md](en/privacy.md) |
| Coordonnées (`CONTACT_INFORMATION`) | [fr/coordonnees.md](fr/coordonnees.md) | [en/contact.md](en/contact.md) |

## Comment elles arrivent sur le site

Ces textes vivent dans **Shopify > Paramètres > Politiques**, pas dans le thème : c'est là que la caisse Shopify les lit pour afficher ses liens. Le pied de page du thème affiche automatiquement chaque politique remplie.

```bash
npm run legal   # écrit legal/shopify/<POLITIQUE>.html : le français d'abord, puis l'anglais
```

Les fichiers de [`shopify/`](shopify/) sont prêts à copier. Pour chaque politique :

1. Ouvre le fichier sur GitHub et clique sur **Copier** (deux carrés, en haut à droite).
2. Dans Shopify > Paramètres > Politiques, ouvre la politique du même nom.
3. Passe l'éditeur en mode HTML (**</>**), remplace tout le contenu par le texte copié, puis **Enregistrer**.

| Fichier | Politique Shopify |
|---|---|
| [`TERMS_OF_SERVICE.html`](shopify/TERMS_OF_SERVICE.html) | Conditions d'utilisation |
| [`REFUND_POLICY.html`](shopify/REFUND_POLICY.html) | Politique de remboursement |
| [`SHIPPING_POLICY.html`](shopify/SHIPPING_POLICY.html) | Politique d'expédition |
| [`PRIVACY_POLICY.html`](shopify/PRIVACY_POLICY.html) | Politique de confidentialité |
| [`CONTACT_INFORMATION.html`](shopify/CONTACT_INFORMATION.html) | Coordonnées |

## Avant l'ouverture des ventes

Les crochets `[… à ajouter …]` sont des renseignements obligatoires (Loi sur la protection du consommateur, art. 54.4) qui n'existent pas encore :

- le nom légal du propriétaire ;
- l'adresse professionnelle (jamais l'adresse du domicile) ;
- un numéro de téléphone professionnel ;
- le NEQ, après l'immatriculation au Registraire des entreprises.

Après chaque changement : mettre à jour la date « Version du … » en français et en anglais, et le réglage « Version des conditions » du thème, enregistré avec chaque commande.

## Sources (consultées en décembre 2026)

- Loi sur la protection du consommateur (RLRQ, c. P-40.1), art. 10, 11.1, 19.1, 37, 38, 54.4, 54.5, 54.7, 54.8, 54.9 et 54.13 : [LégisQuébec](https://www.legisquebec.gouv.qc.ca/fr/document/lc/P-40.1).
- Loi sur la protection des renseignements personnels dans le secteur privé (RLRQ, c. P-39.1), art. 3.1, 3.2, 3.5, 3.8, 4.1, 8, 8.1, 8.2, 9.1, 12, 17 et 27.
- Charte de la langue française, art. 55 (version française remise d'abord, depuis le 1er juin 2023).
- Loi sur la concurrence : indications fausses ou trompeuses, prix partiels.

Ces textes ne remplacent pas l'avis d'un avocat. À faire relire avant l'ouverture des ventes : un avocat en droit de la consommation pour les conditions et les retours, un juriste en protection des renseignements personnels pour la confidentialité.
