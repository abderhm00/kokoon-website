/* KOKOON — générateur du dos « AWAY FROM MY OLD SELF ».
   Même géométrie que le fichier d'impression v3 (unités de conception = pixels de la photo de référence).
   Une seule source pour : l'aperçu 3D, l'aperçu 2D et le PNG d'impression (25 cm, 300 dpi). */
import G from '../build/glyphs.json';

export const COLORWAYS = {
  blanc: { label: 'Blanc', tee: '#F3F3F0', box: '#0E2233', text: '#0E2233' },
  gris: { label: 'Gris chiné', tee: '#A3A5A8', box: '#831024', text: '#0E2233' },
  noir: { label: 'Noir', tee: '#141416', box: '#FD6E6E', text: '#F2F5F7' }
};

const BW = G.box.w, BH = G.box.h, BR = G.box.r, CY = BH / 2;
const T = G.minus.t;                       // épaisseur des barres du signe
const N25 = G.n25, SLOT_W = G.slotw;
const NH = N25[3] - N25[1];
// écarts de la photo de référence (« −25 KG ») et minimums de la maquette « +888 LBS »
const SIGN_END = { short: 43.5, normal: G.minus.len };
const GAP_L = { ref: N25[0] - G.minus.len, min: 11.5 };
const GAP_NU = { ref: G.kgx[0] - N25[2], min: 8.5 };
const MARGIN_R = BW - G.kgx[1];
const PLUS_VX = G.minus.len / 2, PLUS_VH = 44;
// encre totale (le texte dépasse un peu l'encadré)
const X_MIN = Math.min(0, G.textBounds[0]), X_MAX = Math.max(BW, G.textBounds[2]);
const Y_MIN = 0, Y_MAX = G.textBounds[3];
export const ART = { w: X_MAX - X_MIN, h: Y_MAX - Y_MIN, x0: X_MIN, y0: Y_MIN, ratio: (Y_MAX - Y_MIN) / (X_MAX - X_MIN) };
export const PRINT_CM = 25;
export const PRINT_DPI = 300;
export const PRINT_PX = Math.round(PRINT_CM / 2.54 * PRINT_DPI);   // 2953

const cache = new Map();
const P = (d) => { let p = cache.get(d); if (!p) { p = new Path2D(d); cache.set(d, p); } return p; };

/** Nettoie l'entrée : signe « + » ou « − », 1 à 3 chiffres, KG ou LBS. */
export function normalize(o) {
  const sign = o && (o.sign === '+' || o.sign === 'plus') ? '+' : '-';
  let num = String((o && o.num) ?? '').replace(/\D/g, '').slice(0, 3);
  if (!num) num = '0';
  if (num.length > 1) num = num.replace(/^0+(?=\d)/, '');
  const unit = o && String(o.unit).toUpperCase() === 'LBS' ? 'LBS' : 'KG';
  return { sign, num, unit };
}

function numberInk(num) {
  const trk = G.track * G.upem;
  let x = 0; const glyphs = [];
  for (let i = 0; i < num.length; i++) {
    const ch = num[i], gl = G.digits[ch];
    glyphs.push({ ch, x });
    x += gl.adv + (G.kern[ch + (num[i + 1] || '')] || 0) + (i < num.length - 1 ? trk : 0);
  }
  const first = G.digits[num[0]], last = G.digits[num[num.length - 1]];
  const inkL = glyphs[0].x + first.x0;
  const inkR = glyphs[glyphs.length - 1].x + last.x1;
  return { glyphs, inkL, w: (inkR - inkL) * G.sy };
}

/** Calcule la mise en page du bloc (signe, chiffre, unité) dans l'encadré, en unités de conception. */
export function layout(input) {
  const o = normalize(input);
  const n = o.num.length;
  const signEnd = n >= 3 ? SIGN_END.short : SIGN_END.normal;
  const ink = numberInk(o.num);
  const unitW = SLOT_W;
  const avail = BW - signEnd;
  const fixedRef = GAP_L.ref + GAP_NU.ref + unitW + MARGIN_R;
  const fixedMin = GAP_L.min + GAP_NU.min + unitW + MARGIN_R;
  let gapL, gapNU, xs = 1, margin;
  if (ink.w + fixedRef <= avail) {
    // assez de place : l'unité garde toujours la même distance avec le bord droit (comme sur la photo) ;
    // le chiffre, à sa largeur naturelle, se place entre le signe et l'unité, l'espace libre partagé comme sur la photo
    margin = MARGIN_R;
    const extra = avail - (ink.w + fixedRef);
    gapL = GAP_L.ref + extra * GAP_L.ref / (GAP_L.ref + GAP_NU.ref);
    gapNU = GAP_NU.ref + extra * GAP_NU.ref / (GAP_L.ref + GAP_NU.ref);
  } else if (ink.w + fixedMin <= avail) {
    // un peu serré : on resserre les écarts vers ceux de la maquette « +888 LBS »
    const t = (ink.w + fixedRef - avail) / (fixedRef - fixedMin);
    gapL = GAP_L.ref + (GAP_L.min - GAP_L.ref) * t;
    gapNU = GAP_NU.ref + (GAP_NU.min - GAP_NU.ref) * t;
    margin = MARGIN_R;
  } else {
    // très large (« 888 ») : écarts minimums et chiffres condensés, même hauteur
    gapL = GAP_L.min; gapNU = GAP_NU.min; margin = MARGIN_R;
    xs = (avail - fixedMin) / ink.w;
  }
  const numX = signEnd + gapL;
  const numW = ink.w * xs;
  const unitX = numX + numW + gapNU;
  const sx = G.sy * xs, sy = G.sy;
  const digits = ink.glyphs.map((g) => ({ d: G.digits[g.ch].d, a: sx, b: sy, e: numX + (g.x - ink.inkL) * sx, f: G.ty }));
  const rects = [[-5, CY - T / 2, signEnd + 5, T]];
  if (o.sign === '+') rects.push([PLUS_VX - T / 2, CY - PLUS_VH / 2, T, PLUS_VH]);
  return {
    o, rects, digits,
    unit: { d: o.unit === 'LBS' ? (G.unit.LBS_c || G.unit.LBS) : G.unit.KG, e: unitX, f: CY },
    metrics: { signEnd, gapL, gapNU, margin, xs, numX, numW, unitX }
  };
}

/** Dessine le dos dans ctx. L'unité de conception est mise à l'échelle par `scale`, l'origine en (ox, oy).
    Les chiffres sont « défoncés » : transparents, la couleur du t-shirt passe à travers. */
export function draw(ctx, input, colorway, scale = 1, ox = 0, oy = 0) {
  const c = typeof colorway === 'string' ? COLORWAYS[colorway] : colorway;
  const L = input && input.rects ? input : layout(input);
  const base = [scale, 0, 0, scale, ox - X_MIN * scale, oy - Y_MIN * scale];
  ctx.save();
  ctx.setTransform(...mul(ctx.getTransform ? ctx.getTransform() : null, base));
  // encadré
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = c.box;
  roundRect(ctx, 0, 0, BW, BH, BR); ctx.fill();
  // défonce : signe, chiffres, unité
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = '#000';
  for (const r of L.rects) { ctx.fillRect(r[0], r[1], r[2], r[3]); }
  for (const g of L.digits) { ctx.save(); ctx.transform(g.a, 0, 0, g.b, g.e, g.f); ctx.fill(P(g.d)); ctx.restore(); }
  ctx.save(); ctx.translate(L.unit.e, L.unit.f); ctx.fill(P(L.unit.d)); ctx.restore();
  // texte
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = c.text;
  ctx.fill(P(G.text));
  ctx.restore();
  return L;
}

function mul(m, b) {
  if (!m) return b;
  const [a1, b1, c1, d1, e1, f1] = [m.a, m.b, m.c, m.d, m.e, m.f];
  const [a2, b2, c2, d2, e2, f2] = b;
  return [a1 * a2 + c1 * b2, b1 * a2 + d1 * b2, a1 * c2 + c1 * d2, b1 * c2 + d1 * d2, a1 * e2 + c1 * f2 + e1, b1 * e2 + d1 * f2 + f1];
}

function roundRect(ctx, x, y, w, h, r) {
  const k = 0.5522847498 * r;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y); ctx.bezierCurveTo(x + w - r + k, y, x + w, y + r - k, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.bezierCurveTo(x + w, y + h - r + k, x + w - r + k, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.bezierCurveTo(x + r - k, y + h, x, y + h - r + k, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.bezierCurveTo(x, y + r - k, x + r - k, y, x + r, y);
  ctx.closePath();
}

/** Canvas du dos à la largeur demandée (fond transparent). */
export function canvasAt(input, colorway, widthPx, canvas) {
  const scale = widthPx / ART.w;
  const w = Math.round(widthPx), h = Math.round(ART.h * scale);
  const cv = canvas || document.createElement('canvas');
  if (cv.width !== w) cv.width = w;
  if (cv.height !== h) cv.height = h;
  const ctx = cv.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);
  draw(ctx, input, colorway, scale, 0, 0);
  return cv;
}

/* ---------- PNG d'impression : 25 cm de large, 300 dpi écrits dans le fichier ---------- */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(bytes) { let c = 0xffffffff; for (let i = 0; i < bytes.length; i++) c = CRC[(c ^ bytes[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function withDpi(buf, dpi) {
  const src = new Uint8Array(buf);
  const ppm = Math.round(dpi / 0.0254);
  const chunk = new Uint8Array(21);
  const dv = new DataView(chunk.buffer);
  dv.setUint32(0, 9);
  chunk.set([0x70, 0x48, 0x59, 0x73], 4);          // « pHYs »
  dv.setUint32(8, ppm); dv.setUint32(12, ppm); chunk[16] = 1;
  dv.setUint32(17, crc32(chunk.subarray(4, 17)));
  const at = 33;                                    // après la signature et l'en-tête IHDR
  const out = new Uint8Array(src.length + chunk.length);
  out.set(src.subarray(0, at), 0); out.set(chunk, at); out.set(src.subarray(at), at + chunk.length);
  return out;
}

export async function printBlob(input, colorway) {
  const cv = canvasAt(input, colorway, PRINT_PX);
  const blob = await new Promise((res) => cv.toBlob(res, 'image/png'));
  const buf = await blob.arrayBuffer();
  return new Blob([withDpi(buf, PRINT_DPI)], { type: 'image/png' });
}

export function fileName(input, colorway) {
  const o = normalize(input);
  return `kokoon-dos-${colorway}-${o.sign === '+' ? 'plus' : 'moins'}${o.num}${o.unit.toLowerCase()}.png`;
}

export function label(input) {
  const o = normalize(input);
  return `${o.sign === '+' ? '+' : '−'}${o.num} ${o.unit}`;
}
