# Tester une commande de bout en bout

Durée : 10 minutes. À faire après chaque gros changement, et avant d'ouvrir les ventes.

## Avant

- Le moyen de paiement manuel « Commande test (aucun paiement) » existe ([shopify/README.md](../shopify/README.md), section 3).
- Le courriel « Nouvelle commande » est installé (section 1).

## Le parcours

1. Ouvre l'aperçu du thème « kokoon-website/shopify » (Boutique en ligne > Thèmes > … > Aperçu), puis la fiche du t-shirt.
2. Crée un dos : couleur, signe, chiffre, unité, emplacement, taille. Le récapitulatif « Ton t-shirt : … » doit suivre chaque changement.
3. Clique sur **Ajouter au panier** sans cocher la case : un message rouge doit apparaître et rien n'est ajouté.
4. Coche la case de vérification, puis **Ajouter au panier**. Le panier s'ouvre.
5. Clique sur **Passer à la caisse** sans cocher la case des conditions : un message doit apparaître.
6. Coche la case des conditions, puis **Passer à la caisse**.
7. À la caisse : adresse de test, mode de livraison, puis le paiement **Commande test (aucun paiement)**. Les liens des politiques doivent apparaître au bas de la caisse.
8. Confirme la commande.

## Ce que tu dois recevoir

- **Courriel « Nouvelle commande »** (personnel) : le chiffre en gros, le bouton **Télécharger le PNG d'impression**, la confirmation de l'article personnalisé, et la ligne « Conditions acceptées : Oui · v… · heure UTC ».
- **Le PNG** : ouvre-le. Il doit faire 2 953 pixels de large (25 cm à 300 ppp), avec un fond transparent et les couleurs de la couleur de t-shirt choisie.
- **Courriel « Confirmation de commande »** (client) : le bloc « Ton exemplaire du contrat ».

## Après

Dans Shopify, ouvre la commande test et **annule-la**, puis archive-la. Rien n'a été prélevé.
