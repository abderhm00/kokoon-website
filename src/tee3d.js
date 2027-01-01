/* KOKOON — t-shirt 3D (three.js).
   Modèle : « Oversized t-shirt » par kylelhb (Sketchfab, CC BY 4.0), élargi et aplati comme un t-shirt oversize porté,
   occlusion ambiante cuite dans les sommets. Le dos imprimé est dessiné en direct dans une texture canvas
   (même générateur que le fichier d'impression). Le tissu suit la rotation avec un léger retard (ressort amorti). */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, MeshPhysicalMaterial, MeshDepthMaterial, CanvasTexture,
  TextureLoader, SRGBColorSpace, NoColorSpace, DoubleSide, PMREMGenerator, DirectionalLight, HemisphereLight, Group,
  Vector2, Vector4, BufferAttribute, NeutralToneMapping, PCFSoftShadowMap, RGBADepthPacking, LinearMipmapLinearFilter, LinearFilter,
  ShaderChunk
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// le générateur du dos est fourni par la page (window.KKPrint, même code que le fichier d'impression)
const KP = () => window.KKPrint;
const canvasAt = (...a) => KP().canvasAt(...a);
const COLORWAYS = new Proxy({}, { get: (_, k) => KP().COLORWAYS[k] });

/** Charge le modèle : kokoon-tee.js (module JavaScript qui contient le GLB en base64 : servi tel quel par
    les thèmes Shopify et par les aperçus, qui refusent certains types de fichiers) et les deux textures JPEG. */
export async function openBundle(cfg) {
  let b64;
  if (cfg.js) {
    b64 = (await import(cfg.js)).default;
  } else {
    const r = await fetch(cfg.json, { credentials: 'omit' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    b64 = (await r.json()).glb;
  }
  const bin = atob(b64), u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return { glb: u8.buffer, normal: cfg.normal, weave: cfg.weave };
}

// Zones d'impression sur le t-shirt d'origine (Sketchfab, tel quel), en mètres, vues de face (model/rect_orig.py) :
// largeur = 25/57 de la poitrine visible, hauteur = largeur × 286 / 254,62 ; haut à 0,45 largeur sous le col au dos,
// 0,50 largeur devant (au niveau de la poitrine).
// Projection plane : bords parfaitement droits. xL = bord gauche de l'impression pour qui la regarde.
export const PRINT_RECTS = {
  back: { xL: 0.0850068, xR: -0.0843579, yT: 1.5423192, yB: 1.3520816 },
  front: { xL: -0.0843579, xR: 0.0850068, yT: 1.5050600, yB: 1.3148224 }
};
export const PRINT_RECT = PRINT_RECTS.back;
const BODY = { yTop: 1.55, yHem: 0.92, cx: 0, cz: -0.002 };
const TEE_CENTER_Y = 1.272;
// cadrage : 0,71 m de haut et 0,64 m de large (manches comprises) + marge
export const NEED_H = 0.82, NEED_W = 0.72;

const VERT_PARS = /* glsl */`
uniform float uTwist; uniform float uFlare; uniform float uTime; uniform float uSway;
uniform vec4 uBody;
attribute vec4 aAO;
varying float vAO; varying vec2 vKUv; varying float vBackOuter; varying float vFrontOuter; varying vec2 vKPos;
float kkH(float y){ return clamp((uBody.x - y) / (uBody.x - uBody.y), 0.0, 1.0); }
vec2 kkRot(vec2 v, float a){ float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }
float kkAngle(vec3 p){ float h = kkH(p.y); return uTwist * pow(h, 1.55) + uSway * h * h; }
vec3 kkDeform(vec3 p){
  float h = kkH(p.y);
  vec2 d = p.xz - uBody.zw;
  float r = length(d);
  vec2 dir = d / max(r, 1e-4);
  float th = atan(d.y, d.x);
  float fl = uFlare * h * h * h * 0.03 * (1.0 + 0.4 * sin(th * 3.0 + uTime * 1.7));
  d += dir * fl;
  d = kkRot(d, kkAngle(p));
  float sl = smoothstep(0.25, 0.37, abs(p.x));
  p.y += uFlare * sl * 0.012;
  p.xz = uBody.zw + d;
  return p;
}`;

const FRAG_PARS = /* glsl */`
uniform sampler2D uPrint; uniform sampler2D uWeave; uniform vec3 uTee; uniform vec4 uRect;
uniform float uHeather; uniform float uAOAmt;
varying float vAO; varying vec2 vKUv; varying float vBackOuter; varying float vFrontOuter; varying vec2 vKPos;
uniform float uSide;
float kkHash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }`;

function patchMaterial(mat, uniforms) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + VERT_PARS)
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvKUv = uv; vKPos = position.xy; vAO = aAO.r; vBackOuter = smoothstep(0.2, 0.05, normal.z) * step(position.z, 0.02); vFrontOuter = smoothstep(-0.2, -0.05, normal.z) * step(-0.02, position.z);')
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal.xz = kkRot(objectNormal.xz, kkAngle(position));')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = kkDeform(transformed);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + FRAG_PARS)
      .replace('void main() {', 'void main() {\nfloat printA = 0.0;')
      .replace('#include <map_fragment>', /* glsl */`#include <map_fragment>
        float wv = texture2D(uWeave, vKUv).r / 0.887;   // le tissu d'origine du modèle, tel quel
        vec3 tee = uTee * wv;
        float hz = kkHash(floor(vKUv * vec2(2600.0, 1300.0)));
        float hz2 = kkHash(floor(vKUv * vec2(700.0, 5200.0)) + 7.0);
        tee *= 1.0 + uHeather * ((hz - 0.5) * 0.10 + (hz2 - 0.5) * 0.07);
        vec2 pu = vec2((vKPos.x - uRect.x) / (uRect.z - uRect.x), (uRect.y - vKPos.y) / (uRect.y - uRect.w));
        float inside = step(0.0, pu.x) * step(pu.x, 1.0) * step(0.0, pu.y) * step(pu.y, 1.0) * mix(vBackOuter, vFrontOuter, uSide);
        vec4 pr = texture2D(uPrint, clamp(pu, 0.0, 1.0)) * inside;
        printA = pr.a;
        diffuseColor.rgb = tee * (1.0 - pr.a) + pr.rgb * (0.94 + 0.06 * wv);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.74, printA);')
      .replace('#include <normal_fragment_maps>', ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale * (1.0 - 0.5 * printA);'))
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.sheenColor *= (1.0 - 0.85 * printA);\nmaterial.specularColor *= mix(0.45, 0.5, printA);')
      .replace('#include <aomap_fragment>', /* glsl */`#include <aomap_fragment>
        float kao = mix(1.0, smoothstep(0.0, 1.0, vAO), uAOAmt);
        reflectedLight.indirectDiffuse *= kao;
        reflectedLight.indirectSpecular *= kao;
        reflectedLight.directDiffuse *= mix(1.0, kao, 0.45);
        reflectedLight.directSpecular *= mix(1.0, kao, 0.45);`);
  };
  mat.customProgramCacheKey = () => 'kokoon-tee-v1';
}

function patchDepth(mat, uniforms) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + VERT_PARS.replace('attribute vec4 aAO;', '').replace('varying float vAO; varying vec2 vKUv; varying float vBackOuter; varying float vFrontOuter; varying vec2 vKPos;', ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = kkDeform(transformed);');
  };
  mat.customProgramCacheKey = () => 'kokoon-tee-depth-v1';
}

export function webglOK() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { return false; }
}

export class TeeViewer {
  /**
   * @param {HTMLElement} host
   * @param {{glb:string, normal:string, weave:string, colorway?:string, design?:object, yaw?:number, interactive?:boolean, onReady?:Function, onError?:Function, printWidth?:number, pixelRatio?:number}} opts
   */
  constructor(host, opts) {
    this.host = host;
    this.o = Object.assign({ colorway: 'blanc', design: { sign: '-', num: '25', unit: 'KG' }, yaw: Math.PI, interactive: true, printWidth: 1536 }, opts);
    this.colorway = this.o.colorway;
    this.design = this.o.design;
    this.state = { yaw: this.o.yaw, vel: 0, target: null, twist: 0, twistV: 0, flare: 0, lastVel: 0, dragging: false, t: 0 };
    this.disposed = false;
    this._raf = 0;
    this._init();
  }

  _init() {
    const host = this.host;
    const r = this.renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!this.o.preserve });
    r.setPixelRatio(this.o.pixelRatio || Math.min(window.devicePixelRatio || 1, 2));
    r.outputColorSpace = SRGBColorSpace;
    r.toneMapping = NeutralToneMapping;
    r.toneMappingExposure = 1.0;
    r.shadowMap.enabled = true;
    r.shadowMap.type = PCFSoftShadowMap;
    r.setClearColor(0x000000, 0);
    r.domElement.className = 'tee3d__cv';
    r.domElement.setAttribute('aria-hidden', 'true');
    host.appendChild(r.domElement);

    const scene = this.scene = new Scene();
    const pm = new PMREMGenerator(r);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.4;
    pm.dispose();

    const cam = this.camera = new PerspectiveCamera(20, 1, 0.1, 20);
    const hemi = new HemisphereLight(0xffffff, 0x8a9096, 0.4); scene.add(hemi);
    const key = this.key = new DirectionalLight(0xfffaf4, 1.5);
    key.position.set(1.6, 3.2, 3.0); key.target.position.set(0, TEE_CENTER_Y, 0);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    const sc = key.shadow.camera; sc.left = -0.55; sc.right = 0.55; sc.top = 0.55; sc.bottom = -0.55; sc.near = 1; sc.far = 8;
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.012; key.shadow.radius = 6; key.shadow.blurSamples = 16;
    scene.add(key, key.target);
    const rim = new DirectionalLight(0xe8f2ff, 0.8); rim.position.set(-2.2, 2.0, -2.4); rim.target.position.set(0, TEE_CENTER_Y, 0); scene.add(rim, rim.target);
    const fill = new DirectionalLight(0xffffff, 0.35); fill.position.set(-2.5, 1.0, 2.0); fill.target.position.set(0, TEE_CENTER_Y, 0); scene.add(fill, fill.target);

    // texture du dos imprimé
    this.printCanvas = document.createElement('canvas');
    canvasAt(this.design, this.colorway, this.o.printWidth, this.printCanvas);
    const pt = this.printTex = new CanvasTexture(this.printCanvas);
    pt.flipY = false; pt.colorSpace = SRGBColorSpace; pt.premultiplyAlpha = true;
    pt.anisotropy = Math.min(8, r.capabilities.getMaxAnisotropy());
    pt.minFilter = LinearMipmapLinearFilter; pt.magFilter = LinearFilter;

    const c = COLORWAYS[this.colorway];
    this.uniforms = {
      uTwist: { value: 0 }, uFlare: { value: 0 }, uTime: { value: 0 }, uSway: { value: 0 },
      uBody: { value: new Vector4(BODY.yTop, BODY.yHem, BODY.cx, BODY.cz) },
      uPrint: { value: pt }, uWeave: { value: null },
      uTee: { value: new Color(c.tee) },
      uRect: { value: ((r) => new Vector4(r.xL, r.yT, r.xR, r.yB))(PRINT_RECTS[this.o.side === 'front' ? 'front' : 'back']) },
      uSide: { value: this.o.side === 'front' ? 1 : 0 },
      uHeather: { value: this.colorway === 'gris' ? 1 : 0 },
      uAOAmt: { value: 0.6 }
    };
    const mat = this.material = new MeshPhysicalMaterial({
      color: 0xffffff, roughness: 0.92, metalness: 0, side: DoubleSide,
      sheen: 1, sheenRoughness: 0.75, sheenColor: new Color(0xffffff),
      normalScale: new Vector2(1.0, 1.0), envMapIntensity: 0.9
    });
    patchMaterial(mat, this.uniforms);
    this._sheenFor(c.tee);

    const tl = new TextureLoader();
    const loadTex = (url, srgb) => new Promise((res, rej) => tl.load(url, (t) => { t.colorSpace = srgb ? SRGBColorSpace : NoColorSpace; t.anisotropy = Math.min(8, r.capabilities.getMaxAnisotropy()); res(t); }, undefined, rej));
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    Promise.all([
      (this.o.glb instanceof ArrayBuffer ? loader.parseAsync(this.o.glb, '') : loader.loadAsync(this.o.glb)),
      loadTex(this.o.normal, false),
      loadTex(this.o.weave, false)
    ]).then(([gltf, nrm, weave]) => {
      if (this.disposed) return;
      mat.normalMap = nrm;
      this.uniforms.uWeave.value = weave;
      mat.needsUpdate = true;
      const group = this.group = new Group();
      gltf.scene.updateMatrixWorld(true);
      const meshes = [];
      gltf.scene.traverse((o) => { if (o.isMesh) meshes.push(o); });
      meshes.forEach((o) => {
        {
          // le modèle est quantifié (entiers + échelle du nœud) : on remet les positions en mètres,
          // pour que le mouvement du tissu et l'impression se calculent dans les vraies dimensions
          const g = o.geometry;
          for (const name of ['position', 'normal']) {
            const a = g.getAttribute(name);
            if (!a || (a.array instanceof Float32Array && !a.normalized)) continue;
            const f = new Float32Array(a.count * 3);
            for (let i = 0; i < a.count; i++) { f[i * 3] = a.getX(i); f[i * 3 + 1] = a.getY(i); f[i * 3 + 2] = a.getZ(i); }
            g.setAttribute(name, new BufferAttribute(f, 3));
          }
          g.applyMatrix4(o.matrixWorld);
          g.computeBoundingSphere(); g.computeBoundingBox();
          o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.set(1, 1, 1);
          if (g.getAttribute('color')) { g.setAttribute('aAO', g.getAttribute('color')); g.deleteAttribute('color'); }
          o.material = mat;
          o.castShadow = true; o.receiveShadow = true;
          const dm = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
          patchDepth(dm, this.uniforms);
          o.customDepthMaterial = dm;
          o.frustumCulled = false;
        }
      });
      meshes.forEach((o) => { o.removeFromParent(); group.add(o); });
      scene.add(group);
      this._resize();
      this.ready = true;
      this.render(true);
      if (this.o.onReady) this.o.onReady(this);
    }).catch((e) => { if (this.o.onError) this.o.onError(e); });

    this._ro = new ResizeObserver(() => { this._resize(); this.render(true); });
    this._ro.observe(host);
    if (this.o.interactive) this._bindPointer();
  }

  _sheenFor(hex) {
    const col = new Color(hex);
    const l = col.r * 0.3 + col.g * 0.59 + col.b * 0.11;
    // le reflet velouté du coton : plus visible sur les couleurs foncées
    this.material.sheenColor.copy(col).lerp(new Color(0xffffff), 0.55).multiplyScalar(l < 0.2 ? 0.42 : l < 0.6 ? 0.3 : 0.16);
    this.material.roughness = l < 0.2 ? 0.86 : 0.92;
  }

  _resize() {
    const w = Math.max(1, this.host.clientWidth), h = Math.max(1, this.host.clientHeight);
    this.renderer.setSize(w, h, false);
    const cam = this.camera;
    cam.aspect = w / h;
    // cadrer le t-shirt (0,76 m de haut avec la marge, 0,80 m de large manches comprises)
    const fov = cam.fov * Math.PI / 180;
    const needH = NEED_H, needW = NEED_W;
    const dH = (needH / 2) / Math.tan(fov / 2);
    const dW = (needW / 2) / (Math.tan(fov / 2) * cam.aspect);
    const d = Math.max(dH, dW) * (this.o.zoom || 1);
    cam.position.set(0, TEE_CENTER_Y + 0.02, d);
    cam.lookAt(0, TEE_CENTER_Y - 0.01, 0);
    cam.updateProjectionMatrix();
  }

  _bindPointer() {
    const el = this.renderer.domElement;
    el.style.touchAction = 'pan-y';
    let lastX = 0, lastT = 0, sx = 0, sy = 0, decided = false, horizontal = false;
    const down = (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      this.state.dragging = true; decided = false; horizontal = false;
      lastX = sx = e.clientX; sy = e.clientY; lastT = performance.now();
      this.state.vel = 0;
      el.setPointerCapture && el.setPointerCapture(e.pointerId);
      this.host.classList.add('is-grabbing');
      this._kick();
    };
    const move = (e) => {
      if (!this.state.dragging) return;
      if (!decided) {
        const dx = Math.abs(e.clientX - sx), dy = Math.abs(e.clientY - sy);
        if (dx + dy > 6) { decided = true; horizontal = dx > dy; if (!horizontal) { up(e); return; } }
      }
      const now = performance.now();
      const dx = e.clientX - lastX;
      const dt = Math.max(1, now - lastT) / 1000;
      const k = 2 * Math.PI / Math.max(320, this.host.clientWidth * 1.1);
      this.state.yaw += dx * k;
      const v = dx * k / dt;
      this.state.vel = this.state.vel * 0.6 + v * 0.4;
      lastX = e.clientX; lastT = now;
      this._kick();
    };
    const up = (e) => {
      if (!this.state.dragging) return;
      this.state.dragging = false;
      if (performance.now() - lastT > 80) this.state.vel *= 0.3;
      this.host.classList.remove('is-grabbing');
      this._kick();
    };
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    this._unbind = () => {
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }

  /** Tourne vers un angle (radians) avec une petite animation. */
  turnTo(yaw) { const s = this.state; let d = yaw - s.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); s.target = s.yaw + d; s.vel = 0; this._kick(); }
  showBack() { this.turnTo(Math.PI); }
  showFront() { this.turnTo(0); }

  setColorway(name) {
    if (!COLORWAYS[name] || name === this.colorway) return;
    this.colorway = name;
    this.uniforms.uTee.value.set(COLORWAYS[name].tee);
    this.uniforms.uHeather.value = name === 'gris' ? 1 : 0;
    this._sheenFor(COLORWAYS[name].tee);
    this._redrawPrint();
  }

  setDesign(d) { this.design = d; this._redrawPrint(); }
  /** emplacement de l'impression : 'back' (dos) ou 'front' (devant) */
  setSide(side) {
    const r = PRINT_RECTS[side === 'front' ? 'front' : 'back'];
    this.uniforms.uRect.value.set(r.xL, r.yT, r.xR, r.yB);
    this.uniforms.uSide.value = side === 'front' ? 1 : 0;
    this.render(true);
  }

  _redrawPrint() {
    canvasAt(this.design, this.colorway, this.o.printWidth, this.printCanvas);
    this.printTex.needsUpdate = true;
    this.render(true);
  }

  _kick() { if (!this._raf && !this.disposed) { this._last = performance.now(); this._raf = requestAnimationFrame((t) => this._tick(t)); } }

  _tick(now) {
    this._raf = 0;
    if (this.disposed) return;
    const s = this.state;
    const dt = Math.min(0.05, Math.max(0.001, (now - (this._last || now)) / 1000));
    this._last = now;
    s.t += dt;
    const prevYaw = s.yaw;
    if (!s.dragging) {
      if (s.target !== null) {
        const d = s.target - s.yaw;
        s.yaw += d * Math.min(1, dt * 7);
        if (Math.abs(d) < 0.0008) { s.yaw = s.target; s.target = null; }
      } else {
        s.yaw += s.vel * dt;
        s.vel *= Math.exp(-dt * 2.6);
        if (Math.abs(s.vel) < 0.01) s.vel = 0;
      }
    }
    const omega = (s.yaw - prevYaw) / dt;
    const alpha = (omega - s.lastVel) / dt;
    s.lastVel = omega;
    // le bas du t-shirt suit avec retard : ressort amorti piloté par l'accélération angulaire
    const k = 38, c = 4.6, beta = 0.016;
    const acc = -k * s.twist - c * s.twistV - beta * Math.max(-60, Math.min(60, alpha));
    s.twistV += acc * dt;
    s.twist += s.twistV * dt;
    s.twist = Math.max(-0.32, Math.min(0.32, s.twist));
    const fTarget = Math.min(1, Math.abs(omega) / 7);
    s.flare += (fTarget - s.flare) * Math.min(1, dt * (fTarget > s.flare ? 6 : 2.2));
    this.uniforms.uTwist.value = s.twist;
    this.uniforms.uFlare.value = s.flare;
    this.uniforms.uTime.value = s.t;
    this.uniforms.uSway.value = 0;
    this.render();
    const moving = s.dragging || s.target !== null || Math.abs(s.vel) > 0 || Math.abs(s.twist) > 0.0005 || Math.abs(s.twistV) > 0.0005 || s.flare > 0.002;
    if (moving) this._kick();
  }

  render(force) {
    if (!this.ready || this.disposed) return;
    if (this.group) this.group.rotation.y = this.state.yaw;
    this.renderer.render(this.scene, this.camera);
  }

  /** Image PNG de la vue actuelle (pour une vignette). */
  snapshot(w, h) {
    const r = this.renderer, prev = new Vector2(); r.getSize(prev);
    if (w && h) { r.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
    this.render(true);
    const url = r.domElement.toDataURL('image/png');
    if (w && h) { r.setSize(prev.x, prev.y, false); this._resize(); this.render(true); }
    return url;
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this._raf);
    this._ro && this._ro.disconnect();
    this._unbind && this._unbind();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
