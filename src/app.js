/* KOKOON — thème « Monographie » : tout le comportement de la boutique.
   Menu, panier (API AJAX de Shopify), configurateur du dos (couleur, signe, chiffre, unité), aperçu 2D immédiat
   puis t-shirt 3D, fil de la communauté (démo), métamorphose, page atelier (fichier d'impression). */
import * as KP from './print.js';

window.KKPrint = KP;
const KK = window.KK || {};
const root = document.documentElement;
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const finePointer = !!(window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches);
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mixc = (c1, c2, t) => c1.map((v, i) => Math.round(lerp(v, c2[i], t)));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- langue : FR | EN (choisie avant l'affichage par le petit script de l'en-tête, gardée dans le navigateur) ---------- */
const I18N = {
  fr: {
    bag_empty: 'Ton panier est vide.', see_tee: 'Voir le t-shirt', qty: 'Quantité', less: 'Enlever un', more: 'Ajouter un', remove: 'Retirer',
    subtotal: 'Sous-total', taxes_note: 'Taxes et livraison calculées à la caisse.',
    test_cart: "Mode test : la caisse fonctionne, mais aucun paiement n'est prélevé et rien n'est expédié. Choisis « Commande test (aucun paiement) ».",
    checkout: 'Passer à la caisse', add_cta: 'Ajouter au panier · {price}', adding: 'Ajout…', added: 'Ajouté au panier', pick_size: 'Choisis ta taille',
    unavailable: "Cette combinaison n'est pas disponible.", add_error: "Impossible d'ajouter au panier. Réessaie dans un instant.",
    anon: 'Anonyme', feed_minus: 'a perdu', feed_plus: 'a pris', like: "J'aime",
    at_back: 'Dos', at_color: 'T-shirt', at_size: 'Format', at_file: 'Fichier',
    c_blanc: 'Blanc', c_gris: 'Gris chiné', c_noir: 'Noir', p_dos: 'Dos', p_devant: 'Devant', at_place: 'Emplacement',
    recap: 'Ton t-shirt : {d}', r_dos: 'au dos', r_devant: 'devant', size_s: 'taille {s}', size_none: 'taille à choisir',
    terms_a: "J'ai lu et j'accepte les {terms} et la {refund}.", terms_t: 'conditions de vente', terms_r: 'politique de retour',
    terms_needed: 'Coche la case pour passer à la caisse.', cookies: 'Témoins (cookies)'
  },
  en: {
    bag_empty: 'Your bag is empty.', see_tee: 'See the tee', qty: 'Quantity', less: 'Remove one', more: 'Add one', remove: 'Remove',
    subtotal: 'Subtotal', taxes_note: 'Taxes and shipping calculated at checkout.',
    test_cart: 'Test mode: checkout works, but no payment is taken and nothing ships. Choose “Commande test (aucun paiement)”.',
    checkout: 'Checkout', add_cta: 'Add to bag · {price}', adding: 'Adding…', added: 'Added to bag', pick_size: 'Choose your size',
    unavailable: 'This combination is not available.', add_error: 'Could not add to bag. Please try again in a moment.',
    anon: 'Anonymous', feed_minus: 'lost', feed_plus: 'gained', like: 'Like',
    at_back: 'Back', at_color: 'Tee', at_size: 'Size', at_file: 'File',
    c_blanc: 'White', c_gris: 'Heather grey', c_noir: 'Black', p_dos: 'Back', p_devant: 'Front', at_place: 'Placement',
    recap: 'Your tee: {d}', r_dos: 'on the back', r_devant: 'on the front', size_s: 'size {s}', size_none: 'size not chosen',
    terms_a: 'I have read and accept the {terms} and the {refund}.', terms_t: 'terms of sale', terms_r: 'returns policy',
    terms_needed: 'Tick the box to go to checkout.', cookies: 'Cookies'
  }
};
let lang = root.getAttribute('data-lang') === 'en' ? 'en' : 'fr';
const t = (k, vars) => { let s = (I18N[lang] && I18N[lang][k]) || I18N.fr[k] || k; if (vars) for (const [a, b] of Object.entries(vars)) s = s.split('{' + a + '}').join(b); return s; };
/* typographie française (espaces fines insécables) seulement en français */
const fr = (s) => (lang === 'fr' ? String(s).replace(/ ([?!:;%»$°])/g, '\u202f$1').replace(/« /g, '«\u202f') : String(s));
const langListeners = new Set();
const I18N_ATTRS = ['aria-label', 'placeholder', 'alt', 'title'];
function applyLangAttrs(scope) {
  I18N_ATTRS.forEach((a) => {
    $$(`[data-en-${a}]`, scope).forEach((el) => {
      if (!el.hasAttribute('data-fr-' + a)) el.setAttribute('data-fr-' + a, el.getAttribute(a) || '');
      el.setAttribute(a, lang === 'en' ? el.getAttribute('data-en-' + a) : el.getAttribute('data-fr-' + a));
    });
  });
  $$('button[data-lang]', scope).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
}
function setLang(l) {
  lang = l === 'en' ? 'en' : 'fr';
  root.setAttribute('data-lang', lang);
  root.lang = lang === 'en' ? 'en' : 'fr-CA';
  try { localStorage.setItem('kokoon.lang', JSON.stringify(lang)); } catch (e) { /* navigation privée */ }
  applyLangAttrs(document);
  langListeners.forEach((fn) => { try { fn(lang); } catch (e) { /* rien */ } });
}
const store = {
  get(k, d) { try { const v = localStorage.getItem('kokoon.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('kokoon.' + k, JSON.stringify(v)); } catch (e) { /* navigation privée */ } }
};
const session = {
  get(k, d) { try { const v = sessionStorage.getItem('kokoon.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { sessionStorage.setItem('kokoon.' + k, JSON.stringify(v)); } catch (e) { /* rien */ } }
};

/* ---------- argent ---------- */
function money(cents) {
  const fmt = lang === 'en' ? '${{amount}}' : (KK.money || '{{amount_with_comma_separator}} $');
  const n = (cents || 0) / 100;
  const val = (dec, th, ds) => { const [i, f] = n.toFixed(dec).split('.'); return i.replace(/\B(?=(\d{3})+(?!\d))/g, th) + (f ? ds + f : ''); };
  return fmt.replace(/\{\{\s*(\w+)\s*\}\}/, (_, k) => ({
    amount: val(2, ',', '.'), amount_no_decimals: val(0, ',', '.'),
    amount_with_comma_separator: val(2, '\u202f', ','), amount_no_decimals_with_comma_separator: val(0, '\u202f', ','),
    amount_with_apostrophe_separator: val(2, "'", '.'), amount_with_period_and_space_separator: val(2, ' ', '.')
  }[k] || val(2, ',', '.'))).replace(/[.,]00(?=\D|$)/, '');
}

/* ---------- le dos : état partagé (accueil et fiche produit) ---------- */
const COLORS = ['blanc', 'gris', 'noir'];
const DEFAULT = { colorway: 'blanc', sign: '-', num: '25', unit: 'KG', place: 'dos' };
const fromQuery = () => {
  const q = new URLSearchParams(location.search), o = {};
  if (COLORS.includes(q.get('c'))) o.colorway = q.get('c');
  if (q.get('s')) o.sign = /^(p|plus|\+)$/i.test(q.get('s')) ? '+' : '-';
  if (q.get('n')) o.num = String(q.get('n')).replace(/\D/g, '').slice(0, 3);
  if (q.get('u')) o.unit = /^l/i.test(q.get('u')) ? 'LBS' : 'KG';
  if (q.get('p')) o.place = /^(devant|front|f)$/i.test(q.get('p')) ? 'devant' : 'dos';
  return o;
};
const design = Object.assign({}, DEFAULT, session.get('design', {}), fromQuery());
if (!COLORS.includes(design.colorway)) design.colorway = 'blanc';
const listeners = new Set();
function setDesign(patch, from) {
  Object.assign(design, patch);
  if (!COLORS.includes(design.colorway)) design.colorway = 'blanc';
  design.num = String(design.num || '').replace(/\D/g, '').slice(0, 3);
  if (design.place !== 'devant') design.place = 'dos';
  session.set('design', design);
  listeners.forEach((fn) => fn(design, from));
}
const printInput = () => ({ sign: design.sign, num: design.num || '0', unit: design.unit });
const label = (d) => KP.label({ sign: d.sign, num: d.num || '0', unit: d.unit });
/* preuve d'un accord (case cochée) : « Oui · v2026-12-30 · 2026-12-30 14:05 UTC », gardée avec la commande */
const stamp = () => `Oui · v${KK.legalVersion || '?'} · ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`;
const queryOf = (d) => `c=${d.colorway}&s=${d.sign === '+' ? 'plus' : 'moins'}&n=${encodeURIComponent(d.num || '0')}&u=${d.unit.toLowerCase()}&p=${d.place === 'devant' ? 'devant' : 'dos'}`;
const sideOf = (d) => (d && d.place === 'devant' ? 'front' : 'back');

/* ---------- contrôles : couleur, signe, chiffre, unité ---------- */
function bindControls(scope) {
  scope.addEventListener('click', (e) => {
    const b = e.target.closest('[data-set]');
    if (!b || !scope.contains(b)) return;
    e.preventDefault();
    setDesign({ [b.dataset.set]: b.dataset.v }, b);
  });
  $$('[data-num]', scope).forEach((inp) => {
    inp.addEventListener('input', () => {
      const v = inp.value.replace(/\D/g, '').slice(0, 3);
      if (v !== inp.value) inp.value = v;
      setDesign({ num: v }, inp);
    });
    inp.addEventListener('blur', () => { if (!inp.value) { inp.value = '0'; setDesign({ num: '0' }, inp); } });
  });
  const sync = () => {
    $$('[data-set]', scope).forEach((b) => b.setAttribute('aria-pressed', String(design[b.dataset.set] === b.dataset.v)));
    $$('[data-num]', scope).forEach((i) => { if (document.activeElement !== i) i.value = design.num; });
    $$('[data-color-name]', scope).forEach((el) => { el.textContent = t('c_' + design.colorway); });
    $$('[data-design-link]', scope).forEach((a) => { const base = a.getAttribute('href').split('?')[0]; a.setAttribute('href', base + '?' + queryOf(design)); });
  };
  listeners.add(sync); sync();
}

/* ---------- la scène : aperçu 2D tout de suite, puis 3D si possible ---------- */
/* adresses complètes : import() dans un script classique se résout depuis le script, pas depuis la page */
const abs = (u) => { try { return new URL(u, document.baseURI).href; } catch (e) { return u; } };
let viewerModule = null;
function loadViewer() {
  if (!viewerModule) viewerModule = import(abs(KK.assets.viewer)).catch((e) => { viewerModule = null; throw e; });
  return viewerModule;
}
let bundlePromise = null;
function loadBundle(mod) {
  if (!bundlePromise) {
    const m = KK.assets.model;
    bundlePromise = mod.openBundle({ js: m.js ? abs(m.js) : '', json: m.json ? abs(m.json) : '', normal: abs(m.normal), weave: abs(m.weave) }).catch((e) => { bundlePromise = null; throw e; });
  }
  return bundlePromise;
}
const supports3D = () => {
  if (!KK.assets || !KK.assets.viewer || !KK.assets.model) return false;
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
};

class Stage {
  constructor(el) {
    this.el = el;
    this.face = sideOf(design);
    this.flat = $('.tee2d', el);
    if (this.flat) this.flat.dataset.face = this.face;
    this.cv = $('.tee2d__print', el);
    this.viewer = null;
    this.raf = 0;
    this.inView = true;
    this.note = $('[data-kk-note]', el.closest('[data-kk-config]') || el);   // sous l'image, à la place de « Glisse pour tourner »
    this.update = this.update.bind(this);
    listeners.add(this.update);
    this.fit = this.fit.bind(this);
    if ('ResizeObserver' in window) new ResizeObserver(this.fit).observe(el); else addEventListener('resize', this.fit);
    this.fit();
    this.update();
    // « Tourner » montre l'autre côté (l'alternative au glisser) ; la mention ramène vers le côté imprimé
    const turn = $('[data-kk-turn]', el);
    if (turn) turn.addEventListener('click', () => this.setFace(this.heading() === 'front' ? 'back' : 'front'));
    if (this.note) this.note.addEventListener('click', () => this.setFace(sideOf(design)));
    if ('IntersectionObserver' in window) new IntersectionObserver((en) => { this.inView = en.some((x) => x.isIntersecting); this.watch(); }).observe(el);
    if (supports3D()) {
      const go = () => this.start3D();
      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((en) => { if (en.some((x) => x.isIntersecting)) { io.disconnect(); go(); } }, { rootMargin: '300px 0px' });
        io.observe(el);
      } else go();
    }
  }
  /* l'aperçu 2D a exactement le cadrage de la caméra 3D (silhouette rendue à 900 × 1000, 0,86 m de large) */
  fit() {
    if (!this.flat) return;
    const W = this.el.clientWidth, H = this.el.clientHeight;
    if (!W || !H) return;
    // même cadrage que la caméra 3D (0,82 m de haut, 0,72 m de large) ; la silhouette 900 × 1000 couvre 0,738 m de large
    const pxPerM = (W / H >= 0.72 / 0.82) ? H / 0.82 : W / 0.72;
    this.flat.style.setProperty('--w', Math.round(0.738 * pxPerM) + 'px');
    // l'ombre au sol suit le bas du t-shirt (ourlet à 0,92 m, centre du cadrage à 1,262 m)
    this.el.style.setProperty('--hem', Math.round(H / 2 + (1.262 - 0.92) * pxPerM) + 'px');
    this.el.style.setProperty('--teew', Math.round(0.62 * pxPerM) + 'px');
  }
  update() {
    const c = KP.COLORWAYS[design.colorway];
    if (this.flat) {
      this.flat.style.setProperty('--tee', c.tee);
      this.flat.dataset.colorway = design.colorway;
      this.flat.dataset.place = sideOf(design);
      const w = Math.round(Math.min(1400, Math.max(500, this.flat.clientWidth * 0.3 * (devicePixelRatio || 1) * 1.4)));
      KP.canvasAt(printInput(), design.colorway, w, this.cv);
    }
    if (this.viewer) { this.viewer.setColorway(design.colorway); this.viewer.setDesign(printInput()); this.viewer.setSide(sideOf(design)); }
    // quand on change l'emplacement, on tourne le t-shirt vers l'impression
    if (this.lastPlace && this.lastPlace !== design.place) this.setFace(sideOf(design));
    this.lastPlace = design.place;
    this.syncNote();
  }
  /* le côté vers lequel le t-shirt va (pendant un tour) ou qu'il montre */
  heading() {
    const s = this.viewer && this.viewer.state;
    if (s && s.target != null) return Math.cos(s.target) > 0 ? 'front' : 'back';
    return this.face;
  }
  setFace(f) {
    const side = f === 'front' ? 'front' : 'back';
    if (this.viewer) {
      if (side === 'front') this.viewer.showFront(); else this.viewer.showBack();
      this.syncNote();
      this.watch();
      return;
    }
    this.show(side);
  }
  show(side) {
    this.face = side;
    if (this.flat) this.flat.dataset.face = side;
    this.syncNote();
  }
  /* « Ton chiffre est au dos » : seulement quand on regarde le côté sans impression */
  syncNote() {
    if (!this.note) return;
    const print = sideOf(design);
    this.note.dataset.side = print;
    this.note.hidden = this.face === print || this.heading() === print;
  }
  /* en 3D, on suit l'angle du t-shirt (glisser, élan, bouton) tant que la scène est à l'écran */
  watch() {
    if (this.raf || !this.viewer || !this.inView) return;
    const tick = () => {
      this.raf = 0;
      if (!this.viewer || !this.inView) return;
      const side = Math.cos(this.viewer.state.yaw) > 0 ? 'front' : 'back';
      if (side !== this.face) this.show(side);
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }
  async start3D() {
    try {
      const mod = await loadViewer();
      const files = await loadBundle(mod);
      const host = $('.stage3d', this.el);
      if (!host) return;
      this.viewer = new mod.TeeViewer(host, {
        glb: files.glb, normal: files.normal, weave: files.weave,
        colorway: design.colorway, design: printInput(), side: sideOf(design), yaw: this.face === 'front' ? 0 : Math.PI,
        printWidth: innerWidth < 700 ? 1024 : 1536,
        onReady: (v) => {
          this.el.classList.add('is-live');
          this.watch();
          if (!reduce) { const y = this.face === 'front' ? 0 : Math.PI; v.state.yaw = y - 0.55; v.render(true); setTimeout(() => v.turnTo(y), 380); }
        },
        onError: () => { this.viewer && this.viewer.dispose(); this.viewer = null; }
      });
    } catch (e) { /* l'aperçu 2D reste */ }
  }
}

/* ---------- le panier : tiroir + API AJAX ---------- */
const Cart = {
  data: null,
  async get() { const r = await fetch((KK.root || '/') + 'cart.js', { headers: { Accept: 'application/json' } }); this.data = await r.json(); this.count(); return this.data; },
  count() { const n = this.data ? this.data.item_count : 0; $$('[data-cart-count]').forEach((el) => { el.textContent = `(${n})`; }); },
  async change(key, quantity) {
    const r = await fetch(KK.cart.change + '.js', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ id: key, quantity }) });
    this.data = await r.json(); this.count(); return this.data;
  }
};
const parseKK = (p) => { if (!p || !p._kk) return null; const a = String(p._kk).split('|'); return a.length >= 5 ? { colorway: a[1], sign: a[2], num: a[3], unit: a[4], place: a[5] === 'devant' ? 'devant' : 'dos' } : null; };
function thumb(d) {
  const c = KP.COLORWAYS[d && d.colorway] || KP.COLORWAYS.blanc;
  const art = d ? KP.canvasAt({ sign: d.sign, num: d.num, unit: d.unit }, d.colorway, 220).toDataURL('image/png') : '';
  const front = d && d.place === 'devant';
  return `<div class="item__pic${front ? ' is-front' : ''}" style="--tee:${c.tee}"><svg viewBox="0 0 900 1000" aria-hidden="true"><use href="#kk-tee-${front ? 'front' : 'back'}"/></svg>${art ? `<img src="${art}" alt="" class="item__art">` : ''}</div>`;
}
const OPT_EN = { blanc: 'White', noir: 'Black', 'gris chine': 'Heather grey', gris: 'Grey' };
function renderBag() {
  const list = $('.bag__list'), foot = $('.bag__foot');
  if (!list) return;
  const c = Cart.data;
  if (!c || !c.items.length) {
    list.innerHTML = `<div class="bag__empty"><p>${esc(fr(t('bag_empty')))}</p><a class="btn btn--line" href="${esc(KK.productUrl || '/')}">${esc(t('see_tee'))}</a></div>`;
    foot.hidden = true;
    return;
  }
  foot.hidden = false;
  list.innerHTML = c.items.map((it) => {
    const d = parseKK(it.properties);
    const opts = (it.options_with_values || []).map((o) => (lang === 'en' ? (OPT_EN[norm(o.value)] || o.value) : o.value));
    const bits = opts.concat(d ? [label(d), t(d.place === 'devant' ? 'p_devant' : 'p_dos')] : []);
    return `<div class="item">${thumb(d)}<div class="item__b">
      <div class="item__t"><span>${esc(it.product_title)}</span><span class="num">${esc(money(it.final_line_price))}</span></div>
      <div class="item__d">${bits.map(esc).join(' · ')}</div>
      <div class="item__a"><div class="qty" role="group" aria-label="${esc(t('qty'))}"><button type="button" data-qty="${esc(it.key)}" data-d="-1" aria-label="${esc(t('less'))}">−</button><span>${it.quantity}</span><button type="button" data-qty="${esc(it.key)}" data-d="1" aria-label="${esc(t('more'))}">+</button></div><button type="button" class="rm" data-rm="${esc(it.key)}">${esc(t('remove'))}</button></div>
    </div></div>`;
  }).join('');
  foot.innerHTML = `<div class="bag__sum"><span>${esc(t('subtotal'))}</span><span class="num">${esc(money(c.total_price))}</span></div>
    <p class="small">${esc(fr(t('taxes_note')))}</p>
    ${KK.testMode ? `<p class="kk-test">${esc(fr(t('test_cart')))}</p>` : ''}
    <label class="kk-check kk-terms"><input type="checkbox" data-kk-terms${termsOk ? ' checked' : ''}><span>${termsLabel()}</span></label>
    <p class="kk-msg" data-kk-terms-msg role="alert" hidden>${esc(fr(t('terms_needed')))}</p>
    <a class="btn btn--wide" href="${esc(KK.cart.checkout)}" data-kk-checkout>${esc(t('checkout'))}</a>`;
}
/* « J'ai lu et j'accepte les conditions de vente et la politique de retour. » : liens vers les pages Shopify si elles existent */
let termsOk = false;
function termsLabel() {
  const L = KK.legal || {};
  const link = (url, txt) => (url ? `<a class="kk-inline" href="${esc(url)}" target="_blank" rel="noopener">${esc(txt)}</a>` : esc(txt));
  const parts = fr(t('terms_a')).split(/(\{terms\}|\{refund\})/);
  return parts.map((p) => (p === '{terms}' ? link(L.terms, t('terms_t')) : p === '{refund}' ? link(L.refund, t('terms_r')) : esc(p))).join('');
}
async function goCheckout(btn) {
  const box = $('[data-kk-terms]'), msg = $('[data-kk-terms-msg]');
  if (!box || !box.checked) { if (msg) msg.hidden = false; if (box) box.focus(); return; }
  btn.setAttribute('aria-busy', 'true');
  try {
    // la preuve de l'accord suit la commande (attribut de panier, visible dans la commande Shopify)
    await fetch(KK.cart.update + '.js', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ attributes: { 'Conditions acceptées': stamp() } }) });
  } catch (e) { /* hors ligne : la caisse affiche aussi les politiques */ }
  location.href = btn.getAttribute('href');
}

/* ---------- surcouches : menu, panier, guide des tailles ---------- */
let returnFocus = null;
const overlayOpen = () => $$('.menu.is-open, .bag.is-open, .modal.is-open').length > 0;
function setInert(on) { ['#main', '#ft', '.hd', '.kk-bar'].forEach((s) => { const el = $(s); if (!el) return; if (on) el.setAttribute('inert', ''); else el.removeAttribute('inert'); }); }
const lock = (on) => { document.body.style.overflow = on ? 'hidden' : ''; };
function openMenu() { const m = $('#menu'); if (!m) return; returnFocus = document.activeElement; m.hidden = false; requestAnimationFrame(() => m.classList.add('is-open')); setInert(true); lock(true); $$('[data-act="menu"]').forEach((b) => b.setAttribute('aria-expanded', 'true')); setTimeout(() => { const a = $('.menu__list a', m); if (a) a.focus({ preventScroll: true }); }, 60); }
function closeMenu(keep) { const m = $('#menu'); if (!m || !m.classList.contains('is-open')) return; m.classList.remove('is-open'); setInert(false); lock(false); $$('[data-act="menu"]').forEach((b) => b.setAttribute('aria-expanded', 'false')); setTimeout(() => { if (!m.classList.contains('is-open')) m.hidden = true; }, 460); if (!keep && returnFocus) returnFocus.focus({ preventScroll: true }); }
async function openBag() {
  const b = $('#bag'); if (!b) return;
  returnFocus = document.activeElement; closeMenu(true);
  if (!Cart.data) { try { await Cart.get(); } catch (e) { /* hors ligne */ } }
  renderBag();
  b.hidden = false; $('.scrim').hidden = false;
  requestAnimationFrame(() => { b.classList.add('is-open'); $('.scrim').classList.add('is-on'); });
  setInert(true); lock(true);
  setTimeout(() => { const c = $('[data-act="bag-close"]', b); if (c) c.focus({ preventScroll: true }); }, 60);
}
function closeBag(keep) { const b = $('#bag'); if (!b || !b.classList.contains('is-open')) return; b.classList.remove('is-open'); $('.scrim').classList.remove('is-on'); setInert(false); lock(false); setTimeout(() => { if (!b.classList.contains('is-open')) { b.hidden = true; if (!overlayOpen()) $('.scrim').hidden = true; } }, 720); if (!keep && returnFocus) returnFocus.focus({ preventScroll: true }); }
function openSizes() { const m = $('#sizes'); if (!m) return; returnFocus = document.activeElement; m.hidden = false; $('.scrim').hidden = false; requestAnimationFrame(() => { m.classList.add('is-open'); $('.scrim').classList.add('is-on'); }); setInert(true); lock(true); setTimeout(() => { const c = $('[data-act="sizes-close"]', m); if (c) c.focus({ preventScroll: true }); }, 60); }
function closeSizes() { const m = $('#sizes'); if (!m || !m.classList.contains('is-open')) return; m.classList.remove('is-open'); if (!$('#bag') || !$('#bag').classList.contains('is-open')) { $('.scrim').classList.remove('is-on'); setInert(false); lock(false); setTimeout(() => { if (!overlayOpen()) $('.scrim').hidden = true; }, 460); } setTimeout(() => { if (!m.classList.contains('is-open')) m.hidden = true; }, 420); if (returnFocus) returnFocus.focus({ preventScroll: true }); }

document.addEventListener('change', (e) => {
  if (e.target.matches('[data-kk-terms]')) { termsOk = e.target.checked; const m = $('[data-kk-terms-msg]'); if (m && termsOk) m.hidden = true; }
});
document.addEventListener('click', async (e) => {
  const co = e.target.closest('[data-kk-checkout]');
  if (co) { e.preventDefault(); goCheckout(co); return; }
  const lb = e.target.closest('button[data-lang]');
  if (lb) { e.preventDefault(); if (lb.dataset.lang !== lang) setLang(lb.dataset.lang); return; }
  const a = e.target.closest('[data-act]');
  if (a) {
    const act = a.dataset.act;
    if (act === 'menu') { e.preventDefault(); openMenu(); }
    else if (act === 'menu-close') { e.preventDefault(); closeMenu(); }
    else if (act === 'bag') { e.preventDefault(); openBag(); }
    else if (act === 'bag-close') { e.preventDefault(); closeBag(); }
    else if (act === 'sizes') { e.preventDefault(); openSizes(); }
    else if (act === 'sizes-close') { e.preventDefault(); closeSizes(); }
    return;
  }
  if (e.target.closest('.scrim')) { closeSizes(); closeBag(); return; }
  if (e.target.closest('.menu__list a')) { closeMenu(true); return; }
  const q = e.target.closest('[data-qty]');
  if (q) {
    const it = Cart.data && Cart.data.items.find((i) => i.key === q.dataset.qty);
    if (it) { q.disabled = true; try { await Cart.change(it.key, Math.max(0, it.quantity + Number(q.dataset.d))); } catch (er) { /* rien */ } renderBag(); }
    return;
  }
  const rm = e.target.closest('[data-rm]');
  if (rm) { rm.disabled = true; try { await Cart.change(rm.dataset.rm, 0); } catch (er) { /* rien */ } renderBag(); }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeSizes(); closeBag(); closeMenu(); } });

/* ---------- en-tête : disparaît en descendant, revient (givré) en remontant ---------- */
let lastY = 0;
function onScroll() {
  const hd = $('.hd'), y = scrollY;
  if (!hd || overlayOpen()) return;
  if (y < 40) hd.classList.remove('is-hidden', 'is-solid');
  else if (y > lastY + 6 && y > 180) hd.classList.add('is-hidden');
  else if (y < lastY - 6) { hd.classList.remove('is-hidden'); hd.classList.add('is-solid'); }
  lastY = y;
}
addEventListener('scroll', onScroll, { passive: true });

/* ---------- apparitions sous le premier écran ---------- */
function setupReveals() {
  if (reduce || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; e.target.classList.remove('rv-wait'); e.target.classList.add('rv-in'); io.unobserve(e.target); }), { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
  const vh = innerHeight;
  $$('[data-rv]').forEach((el) => { if (el.getBoundingClientRect().top < vh * 0.94) { el.classList.add('rv-in'); return; } el.classList.add('rv-wait'); io.observe(el); });
}

/* ---------- fiche produit : variante, consentement, ajout au panier ---------- */
function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim(); }
function initProduct(sec) {
  const dataEl = $('script[data-kk-product]', sec);
  if (!dataEl) return;
  let P; try { P = JSON.parse(dataEl.textContent); } catch (e) { return; }
  const iColor = P.options.findIndex((o) => /couleur|color|colour/i.test(o));
  const iSize = P.options.findIndex((o) => /taille|size/i.test(o));
  const colorValue = { blanc: 'blanc', gris: 'gris', noir: 'noir' };
  let size = null;
  const btn = $('[data-kk-add]', sec), msg = $('[data-kk-msg]', sec), sizesGrp = $('[data-sizes]', sec);
  const consent = $('[data-kk-consent]', sec), pseudo = $('[data-kk-pseudo]', sec);
  const agree = $('[data-kk-agree]', sec), agreeMsg = $('[data-kk-agree-msg]', sec), recap = $('[data-kk-recap]', sec);
  const variantFor = () => P.variants.find((v) => {
    const okC = iColor < 0 || norm(v.options[iColor]).startsWith(colorValue[design.colorway]);
    const okS = iSize < 0 || (size && norm(v.options[iSize]) === norm(size));
    return okC && okS;
  });
  const anyVariant = () => P.variants.find((v) => iColor < 0 || norm(v.options[iColor]).startsWith(colorValue[design.colorway])) || P.variants[0];
  const refresh = () => {
    const v = variantFor() || anyVariant();
    const price = v ? v.price : P.price;
    $$('[data-kk-price]', sec).forEach((el) => { el.textContent = money(price); });
    if (btn && !btn.dataset.busy) btn.textContent = fr(t('add_cta', { price: money(price) }));
    $$('[data-size]', sec).forEach((b) => {
      const vv = P.variants.find((x) => (iColor < 0 || norm(x.options[iColor]).startsWith(colorValue[design.colorway])) && norm(x.options[iSize]) === norm(b.dataset.size));
      b.disabled = !vv || !vv.available;
    });
    if (recap) {
      const bits = [label(design), t(design.place === 'devant' ? 'r_devant' : 'r_dos'), t('c_' + design.colorway), size ? t('size_s', { s: size }) : t('size_none')];
      recap.textContent = fr(t('recap', { d: bits.join(' · ') }));
    }
  };
  listeners.add(refresh);
  $$('[data-size]', sec).forEach((b) => b.addEventListener('click', () => {
    size = b.dataset.size;
    $$('[data-size]', sec).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    if (sizesGrp) sizesGrp.classList.remove('is-missing');
    refresh();
  }));
  if (agree && agreeMsg) agree.addEventListener('change', () => { if (agree.checked) agreeMsg.hidden = true; });
  if (consent && pseudo) {
    const syncC = () => { pseudo.disabled = !consent.checked; pseudo.closest('.kk-consent__pseudo').classList.toggle('is-off', !consent.checked); };
    consent.addEventListener('change', syncC); syncC();
  }
  refresh();
  if (!btn) return;
  initBuyBar(sec, btn, () => size);
  btn.addEventListener('click', async () => {
    if (btn.dataset.busy) return;
    msg.hidden = true;
    if (iSize >= 0 && !size) {
      sizesGrp.classList.add('is-missing');
      btn.textContent = fr(t('pick_size'));
      const first = $('[data-size]:not([disabled])', sizesGrp);
      sizesGrp.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
      if (first) first.focus({ preventScroll: true });
      setTimeout(refresh, 2200);
      return;
    }
    if (agree && !agree.checked) {
      if (agreeMsg) agreeMsg.hidden = false;
      agree.closest('.kk-agree').scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
      agree.focus({ preventScroll: true });
      return;
    }
    const v = variantFor();
    if (!v) { msg.textContent = fr(t('unavailable')); msg.hidden = false; reveal(msg); return; }
    if (!design.num || design.num === '0') { const inp = $('[data-num]', sec); if (inp) inp.focus(); }
    btn.dataset.busy = '1'; btn.textContent = t('adding'); btn.disabled = true;
    const d = Object.assign({}, design, { num: design.num || '0' });
    const props = {
      Impression: label(d),
      Emplacement: d.place === 'devant' ? 'Devant' : 'Dos',
      _kk: ['v2', d.colorway, d.sign, d.num, d.unit, d.place].join('|'),
      _Atelier: (KK.shopUrl || location.origin) + (KK.productUrl || '/products/t-shirt-away-from-my-old-self') + '?view=atelier&' + queryOf(d)
    };
    if (agree) props._Accord = stamp();
    if (consent && consent.checked) {
      const name = (pseudo.value || '').trim().slice(0, 24) || 'Anonyme';
      const now = new Date();
      props['_Communaute'] = `Oui · ${name} · ${now.toISOString().slice(0, 16).replace('T', ' ')}`;
    }
    try {
      const blob = await KP.printBlob(printInput(), d.colorway);
      const file = new File([blob], KP.fileName(printInput(), d.colorway), { type: 'image/png' });
      const ok = await addAjax(v.id, props, file);
      if (!ok) await addClassic(v.id, props, file);
      btn.textContent = t('added');
      await Cart.get();
      openBag();
    } catch (err) {
      try { await addAjax(v.id, props, null); await Cart.get(); openBag(); btn.textContent = t('added'); } catch (e2) {
        msg.textContent = fr(t('add_error')); msg.hidden = false; reveal(msg);
      }
    } finally {
      setTimeout(() => { delete btn.dataset.busy; btn.disabled = false; refresh(); }, 1600);
    }
  });
}
const reveal = (el) => el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
/* la barre d'achat du téléphone : une télécommande du vrai bouton (même texte, même état, mêmes vérifications),
   visible seulement quand le vrai bouton est hors de l'écran et que la fiche est affichée */
function initBuyBar(sec, btn, getSize) {
  const bar = $('[data-kk-buy]', sec);
  if (!bar || !('IntersectionObserver' in window)) return;
  const go = $('[data-kk-buy-add]', bar), num = $('[data-kk-buy-num]', bar), sz = $('[data-kk-buy-size]', bar);
  const sync = () => {
    if (go.textContent !== btn.textContent) go.textContent = btn.textContent;
    go.disabled = btn.disabled;
    num.textContent = label(design);
    sz.textContent = fr(getSize() ? t('size_s', { s: getSize() }) : t('size_none'));
  };
  new MutationObserver(sync).observe(btn, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['disabled'] });
  listeners.add(sync);
  $$('[data-size]', sec).forEach((b) => b.addEventListener('click', sync));
  let btnSeen = false, secSeen = false;
  const show = () => { const on = secSeen && !btnSeen; bar.classList.toggle('is-on', on); bar.inert = !on; };
  new IntersectionObserver((en) => { btnSeen = en[en.length - 1].isIntersecting; show(); }, { threshold: 0.6 }).observe(btn);
  new IntersectionObserver((en) => { secSeen = en[en.length - 1].isIntersecting; show(); }, { rootMargin: '0px 0px -45% 0px' }).observe(sec);
  go.addEventListener('click', () => btn.click());
  sync();
}
async function addAjax(id, props, file) {
  const fd = new FormData();
  fd.append('id', id); fd.append('quantity', '1');
  for (const [k, v] of Object.entries(props)) fd.append(`properties[${k}]`, v);
  if (file) fd.append('properties[_Fichier]', file, file.name);
  const r = await fetch(KK.cart.add + '.js', { method: 'POST', body: fd, headers: { Accept: 'application/json' } });
  if (!r.ok) throw new Error('add ' + r.status);
  const item = await r.json();
  if (!file) return true;
  const val = item && item.properties && item.properties._Fichier;
  if (typeof val === 'string' && /^(https?:)?\/\//.test(val)) return true;
  // le fichier n'a pas été gardé par l'ajout AJAX : on retire la ligne et on passe par le formulaire classique
  try { await fetch(KK.cart.change + '.js', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: item.key, quantity: 0 }) }); } catch (e) { /* rien */ }
  return false;
}
function addClassic(id, props, file) {
  return new Promise((resolve, reject) => {
    let dt;
    try { dt = new DataTransfer(); dt.items.add(file); } catch (e) { reject(e); return; }
    const f = document.createElement('form');
    f.method = 'post'; f.action = KK.cart.add; f.enctype = 'multipart/form-data'; f.hidden = true;
    const add = (n, v) => { const i = document.createElement('input'); i.type = 'hidden'; i.name = n; i.value = v; f.appendChild(i); };
    add('form_type', 'product'); add('utf8', '✓'); add('id', id); add('quantity', '1');
    for (const [k, v] of Object.entries(props)) add(`properties[${k}]`, v);
    add('return_to', location.pathname + (location.search ? location.search + '&' : '?') + 'panier=1');
    const fi = document.createElement('input'); fi.type = 'file'; fi.name = 'properties[_Fichier]'; fi.files = dt.files; f.appendChild(fi);
    document.body.appendChild(f);
    f.submit();
  });
}

/* ---------- la communauté : derniers résultats ----------
   Mode test : fil de démonstration (pseudos inventés, indiqué « Démo »). Sinon : seulement les vrais résultats,
   ajoutés à la main (blocs « Résultat »), sans rotation et sans faux compteur de cœurs. */
function initCommunity(sec) {
  const list = $('[data-feed]', sec);
  if (!list) return;
  const demo = sec.hasAttribute('data-demo');
  let real = [];
  try { real = JSON.parse(($('[data-feed-entries]', sec) || {}).textContent || '[]'); } catch (e) { real = []; }
  const tz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } })();
  let unit = store.get('unit', /^America\//.test(tz) ? 'lbs' : 'kg');
  const unitBtns = $$('[data-unit]', sec);
  const liked = new Set(store.get('likes', []));
  const first = ['Max', 'Gab', 'Sam', 'Lou', 'Alex', 'Yanis', 'Ines', 'Theo', 'Nora', 'Karim', 'Jade', 'Felix', 'Maya', 'Leo', 'Amine', 'Chloe', 'Zack', 'Sofia', 'Noah', 'Lina', 'Hugo', 'Rosalie', 'Omar', 'Elie', 'Marc', 'Ana', 'Jules', 'Sarah', 'Ilyes', 'Mia'];
  const tags = ['', '', '_', '.', '_mtl', '.lift', '_wrestle', '.fit', '_qc', '.trains', '_gym', '.run'];
  const rnd = (a) => a[(Math.random() * a.length) | 0];
  const pseudo = () => {
    if (Math.random() < 0.16) return null;
    let n = rnd(first); const tg = rnd(tags);
    if (Math.random() < 0.35) n = n.toLowerCase();
    if (tg === '_' || tg === '.') return n + tg + (Math.random() < 0.6 ? String(10 + ((Math.random() * 89) | 0)) : rnd(['k', 'b', 'mtl', 'v', 'qc']));
    return n + tg + (Math.random() < 0.3 ? String((Math.random() * 99) | 0) : '');
  };
  let uid = 0;
  const entry = () => {
    const plus = Math.random() < 0.28;
    const kg = plus ? 2 + ((Math.random() * 11) | 0) : 3 + Math.round(Math.pow(Math.random(), 1.4) * 38);
    return { id: 'd' + Date.now() + '-' + (uid++), name: pseudo(), plus, n: kg, u: 'kg', hearts: (Math.random() * 64) | 0 };
  };
  // chaque résultat garde son unité d'origine ; on convertit seulement pour l'affichage
  const val = (e) => { const n = Number(e.n) || 0; if (unit === 'lbs') return e.u === 'lbs' ? n : Math.round(n * 2.20462); return e.u === 'lbs' ? Math.round(n / 2.20462) : n; };
  const html = (e) => {
    const n = val(e), u = unit === 'lbs' ? 'lbs' : 'kg';
    const txt = e.plus ? t('feed_plus') : t('feed_minus');
    const on = liked.has(e.id);
    const count = typeof e.hearts === 'number' ? `<span class="num">${e.hearts + (on ? 1 : 0)}</span>` : '';
    return `<li class="feed__i" data-id="${e.id}"><span class="feed__n">${esc(e.name || t('anon'))}</span><span class="feed__t">${esc(fr(txt))}</span><span class="feed__v num"><b>${e.plus ? '+' : '−'}${n}</b> ${u}</span><button type="button" class="feed__h${count ? '' : ' is-solo'}" aria-pressed="${on}" aria-label="${esc(t('like'))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3 4.6 13a4.6 4.6 0 0 1 6.5-6.5l.9.9.9-.9A4.6 4.6 0 0 1 19.4 13Z"/></svg>${count}</button></li>`;
  };
  let items = demo ? Array.from({ length: 6 }, entry) : real.map((r, i) => ({ id: 'r' + i + '-' + String(r.name || '').slice(0, 12), name: r.name || null, plus: !!r.plus, n: r.n, u: r.u === 'lbs' ? 'lbs' : 'kg' }));
  const render = () => { list.innerHTML = items.map(html).join(''); unitBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.unit === unit))); };
  render();
  langListeners.add(render);
  unitBtns.forEach((b) => b.addEventListener('click', () => { unit = b.dataset.unit; store.set('unit', unit); render(); }));
  list.addEventListener('click', (e) => {
    const h = e.target.closest('.feed__h'); if (!h) return;
    const id = h.closest('.feed__i').dataset.id;
    if (liked.has(id)) liked.delete(id); else liked.add(id);
    store.set('likes', Array.from(liked).slice(-200));
    const it = items.find((x) => x.id === id);
    h.setAttribute('aria-pressed', String(liked.has(id)));
    const c = $('span', h); if (c && it && typeof it.hearts === 'number') c.textContent = it.hearts + (liked.has(id) ? 1 : 0);
    if (liked.has(id) && !reduce) { h.classList.remove('is-pop'); void h.offsetWidth; h.classList.add('is-pop'); }
  });
  if (reduce || !demo) return;
  let paused = false, visible = false;
  sec.addEventListener('pointerenter', () => { paused = true; });
  sec.addEventListener('pointerleave', () => { paused = false; });
  sec.addEventListener('focusin', () => { paused = true; });
  sec.addEventListener('focusout', () => { paused = false; });
  if ('IntersectionObserver' in window) new IntersectionObserver((en) => { visible = en[0].isIntersecting; }).observe(sec);
  setInterval(() => {
    if (paused || !visible || document.hidden) return;
    const e = entry();
    items = [e].concat(items).slice(0, 6);
    const li = document.createElement('div'); li.innerHTML = html(e);
    const node = li.firstChild; node.classList.add('is-new');
    list.insertBefore(node, list.firstChild);
    while (list.children.length > 6) list.lastChild.remove();
    requestAnimationFrame(() => requestAnimationFrame(() => node.classList.remove('is-new')));
  }, 4200);
}

/* ---------- la métamorphose : le trait du logo devient chenille, gel, cocon puis papillon ---------- */
const LOGO = { w: 708.2, stroke: 'M31 597C38.8 377.0 152.5 377.0 160.2 597C168.0 323.7 281.7 323.7 289.5 597C297.3 377.0 411.0 377.0 418.8 597C426.5 323.7 540.2 323.7 548.0 597C555.8 377.0 669.5 377.0 677.2 597' };
const SNOW = [242, 245, 247], NIGHT = [14, 34, 51], NAVY = [14, 34, 51], ICE = [127, 196, 232], FROST = [228, 239, 246], DEEPICE = [52, 116, 158];
const STOPS = [[0, SNOW], [0.32, [205, 226, 240]], [0.66, [44, 82, 114]], [1, NIGHT]];
const bgAt = (w) => { for (let i = 1; i < STOPS.length; i++) { const [t1, c1] = STOPS[i - 1], [t2, c2] = STOPS[i]; if (w <= t2) return mixc(c1, c2, (w - t1) / (t2 - t1)); } return NIGHT; };
const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const Ink = (() => {
  let cur = 0, target = 0, raf = 0, from = 0, t0 = 0;
  const apply = () => root.style.setProperty('--fg-rgb', mixc(NAVY, SNOW, cur).join(' '));
  function step(now) { raf = 0; const k = reduce ? 1 : Math.min(1, (now - t0) / 280); cur = lerp(from, target, k * k * (3 - 2 * k)); apply(); if (k < 1) raf = requestAnimationFrame(step); }
  function to(v, instant) {
    if (instant) { if (raf) cancelAnimationFrame(raf); raf = 0; target = cur = v; apply(); return; }
    if (v === target) return;
    target = v; from = cur; t0 = performance.now();
    if (!raf) raf = requestAnimationFrame(step);
  }
  return { to };
})();
const Aurora = (() => {
  let cv = null, x = null, W = 0, H = 0, raf = 0, last = 0, lvl = 0, strip = null;
  const curtains = [{ y: 0.34, amp: 0.07, f: 0.013, sp: 0.00018, ph: 0, h: 0.32, a: 0.55 }, { y: 0.26, amp: 0.05, f: 0.021, sp: -0.00026, ph: 2, h: 0.24, a: 0.36 }, { y: 0.44, amp: 0.04, f: 0.009, sp: 0.00012, ph: 4, h: 0.2, a: 0.28 }];
  function mkStrip() {
    strip = document.createElement('canvas'); strip.width = 1; strip.height = 64;
    const g0 = strip.getContext('2d'), g = g0.createLinearGradient(0, 64, 0, 0);
    g.addColorStop(0, 'rgba(150, 240, 225, 1)'); g.addColorStop(0.15, 'rgba(90, 210, 200, .85)'); g.addColorStop(0.55, 'rgba(110, 185, 232, .4)'); g.addColorStop(1, 'rgba(110, 185, 232, 0)');
    g0.fillStyle = g; g0.fillRect(0, 0, 1, 64);
  }
  function size() { if (!cv) return; const r = cv.getBoundingClientRect(); W = cv.width = Math.max(1, Math.ceil(r.width / 4)); H = cv.height = Math.max(1, Math.ceil(r.height / 4)); }
  function frame(now) {
    raf = 0;
    if (!cv || lvl < 0.02) return;
    if (now - last >= 40) {
      last = now; x.clearRect(0, 0, W, H); x.globalCompositeOperation = 'lighter';
      curtains.forEach((c) => {
        for (let i = 0; i < W; i += 2) {
          const base = H * (c.y + c.amp * Math.sin(i * c.f + now * c.sp + c.ph) + c.amp * 0.5 * Math.sin(i * c.f * 2.3 - now * c.sp * 1.7));
          const fl = 0.55 + 0.45 * Math.sin(i * 0.12 + now * 0.0011 + c.ph) * Math.sin(i * 0.03 - now * 0.0004), h = H * c.h * (0.6 + 0.5 * fl);
          x.globalAlpha = Math.max(0, c.a * fl); x.drawImage(strip, i, base - h, 2, h);
        }
      });
      x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    }
    if (!reduce) raf = requestAnimationFrame(frame);
  }
  function level(w) { lvl = w; if (!cv) return; cv.style.opacity = (w * 0.85).toFixed(3); if (w >= 0.02 && !raf) raf = requestAnimationFrame(frame); }
  function mount(c) { if (!strip) mkStrip(); cv = c; x = c.getContext('2d'); size(); }
  return { mount, level, size };
})();
function initMeta(sec) {
  const cv = $('.meta__cv', sec), bar = $('.meta__bar', sec), caps = $$('.meta__cap', sec), steps = $$('[data-step]', sec);
  if (!cv) return;
  const x = cv.getContext('2d');
  let W = 0, H = 0, k = 1, raf = 0, visible = false, SH = null, sparks = [], idx = 0, lastKey = '', topPad = 140, capsTop = 0;
  const N = 280, ease = (v) => v * v * (3 - 2 * v);
  function shapes() {
    const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), path = document.createElementNS(ns, 'path');
    svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.style.position = 'absolute';
    path.setAttribute('d', LOGO.stroke); svg.appendChild(path); document.body.appendChild(svg);
    const len = path.getTotalLength(), s0 = [];
    for (let i = 0; i < N; i++) { const q = path.getPointAtLength(len * i / (N - 1)); s0.push([(q.x - LOGO.w / 2) / LOGO.w, (q.y - 495) / LOGO.w]); }
    svg.remove();
    const s1 = s0.map(([px, py], i) => [px * 0.97 + (i % 2 ? 0.004 : -0.004), py * 0.97 + (i % 3 ? 0.003 : -0.003)]);
    const s2 = [], s3 = [];
    for (let i = 0; i < N; i++) {
      const tt = i / (N - 1), th = -Math.PI / 2 + tt * Math.PI * 2 * 2.3, r = 0.55 + 0.45 * Math.sin(Math.PI * tt);
      const cx = 0.16 * r * Math.cos(th), cy = 0.34 * r * Math.sin(th), a = -0.2;
      s2.push([cx * Math.cos(a) - cy * Math.sin(a), cx * Math.sin(a) + cy * Math.cos(a)]);
      const u = tt * Math.PI * 2, rr = 0.34 * Math.abs(Math.sin(2 * u)) * (1.1 - 0.32 * Math.sin(u));
      s3.push([rr * Math.cos(u), rr * Math.sin(u) * 0.92 + 0.03]);
    }
    sparks = Array.from({ length: 46 }, () => { const p = s0[(Math.random() * N) | 0]; return [p[0] + (Math.random() - 0.5) * 0.12, p[1] + (Math.random() - 0.5) * 0.18, Math.random()]; });
    return [s0, s1, s2, s3];
  }
  function size() {
    const r = cv.getBoundingClientRect(); k = Math.min(1.75, devicePixelRatio || 1);
    W = cv.width = Math.max(1, Math.round(r.width * k)); H = cv.height = Math.max(1, Math.round(r.height * k));
    const top = $('.meta__top', sec); topPad = top ? top.getBoundingClientRect().bottom - r.top + 36 : 140;
    const caps = $$('.meta__cap', sec);
    capsTop = caps.length ? Math.min(...caps.map((c) => c.getBoundingClientRect().top - r.top)) - 32 : r.height * 0.75;
  }
  const progress = () => { const r = sec.getBoundingClientRect(); return clamp01(-r.top / Math.max(1, r.height - innerHeight)); };
  const nightOf = (p) => sstep(0.24, 0.42, p) * (1 - sstep(0.7, 0.88, p));
  function paintPage(w, instant) {
    const bg = bgAt(w), key = bg.join(' ');
    if (key !== lastKey) { lastKey = key; root.style.setProperty('--bg-rgb', key); }
    Ink.to(lum(bg) < 0.18 ? 1 : 0, instant);
    Aurora.level(sstep(0.55, 0.95, w));
  }
  function draw(now) {
    raf = 0;
    if (!SH) SH = shapes();
    const p = progress(), w = visible ? nightOf(p) : 0;
    paintPage(w);
    if (bar) bar.style.setProperty('--p', p.toFixed(4));
    const wide = W / k >= 900;
    let sz = wide ? Math.min(W * 0.4, H * 0.62) : Math.min(W * 0.9, H * 0.5);
    let cy = wide ? H * 0.4 : H * 0.38;
    // le point bleu garde toujours la même distance avec la chenille : s'il manque de place entre l'en-tête
    // et le texte du bas, on déplace et on réduit tout le dessin au lieu de pousser le point sur la chenille
    const topY = topPad * k, botY = capsTop * k, UP = 0.57, DOWN = 0.4;
    if (botY - topY < (UP + DOWN) * sz) sz = Math.max(60 * k, (botY - topY) / (UP + DOWN));
    cy = Math.min(Math.max(cy, topY + UP * sz), botY - DOWN * sz);
    const cx = W / 2, time = now / 1000;
    const f1 = ease(clamp01((p - 0.14) / 0.2)), f2 = ease(clamp01((p - 0.4) / 0.22)), f3 = ease(clamp01((p - 0.66) / 0.2));
    const wave = reduce ? 0 : (1 - f1) * 0.022, flap = reduce ? 0 : f3 * 0.1 * Math.sin(time * 2.2);
    const nightness = sstep(0.4, 0.8, w);
    let col = mixc(mixc(NAVY, DEEPICE, f1), mixc(ICE, FROST, f2), nightness);
    col = mixc(col, mixc(NAVY, FROST, nightness), f3);
    x.clearRect(0, 0, W, H);
    x.lineCap = 'round'; x.lineJoin = 'round';
    x.lineWidth = sz * lerp(0.058, 0.019, Math.max(f2, f3 * 0.9));
    x.strokeStyle = `rgb(${col.join(',')})`;
    x.shadowColor = 'rgba(127, 196, 232, .85)'; x.shadowBlur = w * (6 + f2 * 24) * k;
    x.beginPath();
    for (let i = 0; i < N; i++) {
      const a = SH[0][i], b = SH[1][i], c = SH[2][i], d = SH[3][i];
      let px = lerp(a[0], b[0], f1), py = lerp(a[1], b[1], f1);
      py += wave * Math.sin(px * 18 - time * 3.2);
      px = lerp(px, c[0], f2); py = lerp(py, c[1], f2);
      px = lerp(px, d[0] * (1 - Math.abs(flap) * (Math.abs(d[0]) > 0.04 ? 1 : 0)), f3); py = lerp(py, d[1], f3);
      const X = cx + px * sz, Y = cy + py * sz;
      if (i) x.lineTo(X, Y); else x.moveTo(X, Y);
    }
    x.stroke(); x.shadowBlur = 0;
    const sp = f1 * (1 - f2);
    if (sp > 0.02) {
      x.fillStyle = w > 0.5 ? 'rgb(228, 239, 246)' : 'rgb(52, 116, 158)';
      sparks.forEach(([sx, sy, ph]) => { x.globalAlpha = sp * (0.35 + 0.65 * Math.abs(Math.sin(time * 1.6 + ph * 6))); x.beginPath(); x.arc(cx + sx * sz, cy + sy * sz, Math.max(1, sz * 0.0045), 0, 6.283); x.fill(); });
      x.globalAlpha = 1;
    }
    const dy = lerp(lerp(-0.45, -0.42, f2), -0.5, f3), dr = sz * lerp(0.058, 0.044, f2) * (1 + f3 * 0.2);
    const dotY = cy + dy * sz;
    x.fillStyle = '#7FC4E8'; x.shadowColor = 'rgba(127, 196, 232, .9)'; x.shadowBlur = (w * (12 + f2 * 26)) * k;
    x.beginPath(); x.arc(cx, dotY, dr, 0, 6.283); x.fill(); x.shadowBlur = 0;
    const ni = p < 0.2 ? 0 : p < 0.44 ? 1 : p < 0.68 ? 2 : 3;
    if (ni !== idx) {
      idx = ni;
      caps.forEach((c, i) => { c.classList.toggle('is-on', i === idx); if (i === idx) c.removeAttribute('aria-hidden'); else c.setAttribute('aria-hidden', 'true'); });
      steps.forEach((s, i) => s.classList.toggle('is-on', i === idx));
    }
    if (visible && !reduce && (p < 0.42 || p > 0.64)) raf = requestAnimationFrame(draw);
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(draw); };
  size();
  Aurora.mount($('.meta__aurora', sec));
  // l'histoire occupe tout l'écran : après 3 s sans défiler, un petit indicateur montre qu'il y a une suite
  const hint = $('[data-story-hint]', sec);
  if (hint) {
    let timer = 0;
    const pinned = () => { const r = sec.getBoundingClientRect(); return r.top <= 1 && r.bottom > innerHeight * 1.15; };
    const arm = () => { clearTimeout(timer); hint.classList.remove('is-on'); if (pinned()) timer = setTimeout(() => { if (pinned()) hint.classList.add('is-on'); }, 3000); };
    addEventListener('scroll', arm, { passive: true });
    arm();
  }
  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', () => { size(); Aurora.size(); wake(); }, { passive: true });
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; if (!visible) paintPage(0, true); wake(); }).observe(sec);
  wake();
}

/* ---------- le sommaire : une image suit le pointeur ---------- */
function initPeek(list) {
  const el = $('.peek');
  if (!list || !el || !finePointer || reduce) return;
  let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, on = false;
  const loop = () => { raf = 0; cx += (tx - cx) * 0.16; cy += (ty - cy) * 0.16; el.style.transform = `translate3d(${cx}px, ${cy}px, 0) rotate(${Math.max(-6, Math.min(6, (tx - cx) * 0.04))}deg)`; if (on || Math.abs(tx - cx) > 0.5) raf = requestAnimationFrame(loop); };
  list.addEventListener('pointermove', (e) => {
    const a = e.target.closest('a[data-peek]'); if (!a) return;
    tx = e.clientX + 28; ty = e.clientY - el.offsetHeight / 2;
    if (!on) { cx = tx; cy = ty; }
    const b = $('.ph__txt b', el); if (b && b.textContent !== a.dataset.peek) b.textContent = a.dataset.peek;
    on = true; el.classList.add('is-on');
    if (!raf) raf = requestAnimationFrame(loop);
  });
  list.addEventListener('pointerleave', () => { on = false; el.classList.remove('is-on'); });
}

/* ---------- l'atelier : refaire le fichier d'impression d'une commande ---------- */
function initAtelier(sec) {
  const q = fromQuery();
  const d = Object.assign({}, DEFAULT, q);
  if (!d.num) d.num = '0';
  const box = $('[data-atelier-preview]', sec), info = $('[data-atelier-info]', sec), dl = $('[data-atelier-dl]', sec);
  const c = KP.COLORWAYS[d.colorway];
  box.style.setProperty('--tee', c.tee);
  const cv = KP.canvasAt({ sign: d.sign, num: d.num, unit: d.unit }, d.colorway, 900);
  cv.className = 'atelier__cv'; box.appendChild(cv);
  const renderInfo = () => {
    const h = (25 * KP.ART.ratio).toFixed(1);
    info.innerHTML = `<div><dt>${esc(t('at_back'))}</dt><dd>${esc(label(d))}</dd></div><div><dt>${esc(t('at_place'))}</dt><dd>${esc(t(d.place === 'devant' ? 'p_devant' : 'p_dos'))}</dd></div><div><dt>${esc(t('at_color'))}</dt><dd>${esc(t('c_' + d.colorway))}</dd></div><div><dt>${esc(t('at_size'))}</dt><dd>25 × ${lang === 'fr' ? h.replace('.', ',') : h} cm · 300 dpi</dd></div><div><dt>${esc(t('at_file'))}</dt><dd>${esc(KP.fileName(d, d.colorway))}</dd></div>`;
  };
  renderInfo();
  langListeners.add(renderInfo);
  dl.addEventListener('click', async () => {
    dl.disabled = true;
    const blob = await KP.printBlob({ sign: d.sign, num: d.num, unit: d.unit }, d.colorway);
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = KP.fileName(d, d.colorway);
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    dl.disabled = false;
  });
}

/* ---------- témoins : le bandeau de Shopify (Paramètres > Confidentialité des clients) ---------- */
function initCookies() {
  const btns = $$('[data-kk-cookies]');
  if (!btns.length) return;
  let tries = 0;
  const check = () => {
    const pb = window.privacyBanner;
    if (pb && typeof pb.showPreferences === 'function') {
      btns.forEach((b) => { b.hidden = false; b.addEventListener('click', () => pb.showPreferences()); });
      return;
    }
    if (++tries < 20) setTimeout(check, 500);
  };
  check();
}

/* ---------- démarrage ---------- */
function start() {
  applyLangAttrs(document);
  langListeners.add(() => { renderBag(); listeners.forEach((fn) => fn(design, 'lang')); });
  $$('[data-kk-config]').forEach(bindControls);
  $$('[data-kk-stage]').forEach((el) => new Stage(el));
  $$('[data-kk-product]').forEach((el) => initProduct(el.closest('section') || document));
  $$('[data-kk-community]').forEach(initCommunity);
  $$('.meta').forEach(initMeta);
  $$('.idx').forEach(initPeek);
  $$('[data-kk-atelier]').forEach(initAtelier);
  initCookies();
  setupReveals();
  Cart.get().then(() => {
    const q = new URLSearchParams(location.search);
    if (q.has('panier') || location.hash === '#panier') { q.delete('panier'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '')); openBag(); }
  }).catch(() => {});
  onScroll();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
