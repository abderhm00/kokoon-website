# KOKOON — custom Shopify theme “Monographie”

Custom Shopify Online Store 2.0 theme for **KOKOON**, a Montreal gym-apparel brand. Its oversized T-shirts carry the buyer's own progress on the back (for example “−25 KG — Away from my old self”), so the site is built around a live product configurator.

![Product page: 3D T-shirt, “Turn” button and the number placement option](docs/product-page.jpg)

## Highlights

- **Live 3D configurator.** A three.js viewer (bundled, no CDN) shows the T-shirt. Drag it, or press **Turn**. The back print is projected flat onto the 3D model and updates as you change the sign, the number (1 to 3 digits), the unit (kg or lbs), the colour and the placement (back or front).
- **Print file made in the browser.** Each cart line gets a 25 cm, 300 dpi PNG of the customer's design (hidden line-item property) and a link that renders the file again. No paid app.
- **Bilingual FR / EN without an app.** Every text has a French and an English setting in the theme editor; the visitor's choice is kept in the browser.
- **Accessibility.** A button alternative to dragging (WCAG 2.2, criterion 2.5.7), visible focus, reduced-motion support, labels for screen readers.
- **Performance.** A 2D preview shows at once; the 3D viewer loads only when the stage scrolls into view. No third-party scripts.
- **Test mode.** The whole flow (customise, cart, checkout) works while no payment is taken.
- **Legal by design (Québec).** Versioned terms, returns, shipping and privacy texts in [`legal/`](legal/), French first. Two unticked confirmations (the custom tee, then the terms) are required before checkout, and each one is stored on the order with the terms version and a UTC timestamp. The community feed only shows customers who gave express consent.
- **Print file by email.** The staff “New order” email template ([`shopify/notifications/`](shopify/notifications/)) gives a download button for each PNG.
- **CI/CD.** Every pull request runs the build and Theme Check; every merge deploys the theme to Shopify.
- **Theme Check: 0 offenses.**

## Structure

| Folder | What it holds |
|---|---|
| `theme/` | The Shopify theme: Liquid sections and snippets, JSON templates, locales, assets |
| `src/app.js` | Interface: configurator controls, the 3D stage, the cart drawer, the language switch |
| `src/tee3d.js` | The three.js viewer: model loading, flat print projection, drag and momentum |
| `src/print.js` | The back print: layout rules and the 300 dpi PNG |
| `build/` | Glyph outlines, Theme Check script, legal texts → Shopify policy HTML |
| `legal/` | Terms, returns, shipping, privacy and contact pages (FR and EN) |
| `shopify/` | Email templates and admin settings that live outside the theme |
| `docs/` | Test guide for a full order |

## Build and checks

```bash
npm ci
npm run build   # bundles src/ into theme/assets/
npm run check   # Shopify Theme Check on theme/ (fails on any error)
```

## Continuous deployment

```
pull request → checks (build + Theme Check) → merge into main → GitHub Action → branch shopify → Shopify theme
```

- `main` holds the source: `theme/`, `src/`, `build/`, `legal/`.
- The branch `shopify` holds only the theme files (the content of `theme/`, at the root), because the Shopify GitHub integration reads the default theme folder structure. It is connected to the store, so every update of that branch updates the theme in the Shopify admin.
- [`deploy-shopify.yml`](.github/workflows/deploy-shopify.yml) rebuilds `shopify` from `theme/` with `git subtree split` on every push to `main` that touches `theme/` (script: [`deploy-shopify.sh`](.github/scripts/deploy-shopify.sh)). GitHub is the only source of the site: if the `shopify` branch received commits that don't come from `main` (the Shopify theme editor, or Shopify sending back its own files), the job adds a commit on top of them with exactly the files of `main`. It never force-pushes, so those commits stay in the history, and the job summary lists them with their files.
- [`check.yml`](.github/workflows/check.yml) runs the build and Theme Check on every pull request.

## Credits

- 3D model: “[Oversized t-shirt](https://sketchfab.com/3d-models/oversized-t-shirt-3b6e78d6a1a74370a6e5af6f312d38f7)” by kylelhb, licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), modified for KOKOON.
- Built by Abderrahmane, founder of KOKOON, with the help of AI tools (Claude).

## Licence

© 2026 KOKOON. All rights reserved. The code is public so that it can be read, as a portfolio. Copying, reusing or redistributing it requires written permission. The KOKOON name, the logo and the back print design are not licensed.

---

**En français :** thème Shopify sur mesure de la marque montréalaise KOKOON : configurateur 3D, fichier d'impression généré dans le navigateur, site bilingue sans application. Le code est visible pour mon portfolio ; tous droits réservés.
