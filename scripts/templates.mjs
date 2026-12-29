import { PATH, hash } from "./constants.mjs";
import { extractKey } from "./chroma.mjs";
import { PRESETS, buildFrameSVG, buildMaskSVG, normalizeStyle, windowOf } from "./svg-frames.mjs";
import { getCustomTemplates } from "./store.mjs";

export const GM_TEMPLATES = [
  { id: "r-jogadores", kind: "raster", builtin: true, name: "Jogadores", category: "jogador", src: `${PATH}/assets/templates/modelo-jogadores.png`, key: "#1430e8", tol: 60 },
  { id: "r-npc", kind: "raster", builtin: true, name: "NPC", category: "npc", src: `${PATH}/assets/templates/card-npc.png`, key: "#f61aff", tol: 60 },
  { id: "r-inimigo", kind: "raster", builtin: true, name: "Inimigo", category: "criatura", src: `${PATH}/assets/templates/card-inimigo.png`, key: "#f61aff", tol: 60 }
];

export function allTemplates() {
  return [...GM_TEMPLATES, ...getCustomTemplates(), ...PRESETS];
}

export function findTemplate(id) {
  return allTemplates().find(t => t.id === id) ?? null;
}

export function ensureTemplate(card) {
  if ( findTemplate(card.template) ) return false;
  card.template = card.style ? PRESETS[0].id : GM_TEMPLATES[0].id;
  return true;
}

const images = new Map();

export function loadImage(src) {
  if ( !src ) return Promise.reject(new Error("sem imagem"));
  if ( images.has(src) ) return images.get(src);
  const p = new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    if ( /^https?:\/\//i.test(src) && !src.startsWith(window.location.origin) ) img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`não consegui abrir a imagem "${src}"`));
    img.src = src;
  });
  images.set(src, p);
  p.catch(() => images.delete(src));
  return p;
}


export function svgImage(svg) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("o navegador não desenhou a moldura (SVG)"));
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}

export function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

function scaled(source, w, h) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, c.width, c.height);
  return c;
}

const keyed = new Map();
const prepared = new Map();
const pixels = new Map();
const MAX_PIXELS = 24e6;

export async function keyTemplate(src, key, tol = 60) {
  const id = `${src}|${key}|${tol}`;
  if ( keyed.has(id) ) return keyed.get(id);
  const job = (async () => {
    const img = await loadImage(src);
    const w = img.naturalWidth, h = img.naturalHeight;
    const c = makeCanvas(w, h);
    const ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, w, h);
    const res = extractKey(data, key, { tol, soft: Math.max(tol + 60, 150) });
    const frame = makeCanvas(w, h);
    frame.getContext("2d").putImageData(res.frame, 0, 0);
    const mask = makeCanvas(w, h);
    mask.getContext("2d").putImageData(res.mask, 0, 0);
    return { w, h, frame, mask, box: res.box, coverage: res.coverage };
  })();
  keyed.set(id, job);
  job.catch(() => keyed.delete(id));
  return job;
}

export function styleFor(def, cardStyle) {
  if ( def?.kind !== "vetor" ) return null;
  return normalizeStyle(cardStyle ?? def.style);
}

export function prepare(def, cardStyle, scale = 1) {
  if ( !def ) return Promise.reject(new Error("modelo não encontrado"));
  const sc = Math.max(0.1, Math.round(scale * 100) / 100);
  const style = styleFor(def, cardStyle);
  const id = def.kind === "vetor" ? `v|${hash(style)}|${sc}` : `r|${def.src}|${def.key}|${def.tol}|${sc}`;
  if ( prepared.has(id) ) {
    const p = prepared.get(id);
    prepared.delete(id);
    prepared.set(id, p);
    return p;
  }
  const job = (async () => {
    if ( def.kind === "vetor" ) {
      const geo = windowOf(style);
      const [frameImg, maskImg] = await Promise.all([svgImage(buildFrameSVG(style, sc)), svgImage(buildMaskSVG(style, sc))]);
      const w = geo.W, h = geo.H;
      const frame = scaled(frameImg, w * sc, h * sc);
      const mask = scaled(maskImg, w * sc, h * sc);
      return { kind: "vetor", w, h, scale: sc, frame, mask, box: geo.box, key: id };
    }
    const base = await keyTemplate(def.src, def.key, def.tol);
    const frame = sc === 1 ? base.frame : scaled(base.frame, base.w * sc, base.h * sc);
    const mask = sc === 1 ? base.mask : scaled(base.mask, base.w * sc, base.h * sc);
    return { kind: "raster", w: base.w, h: base.h, scale: sc, frame, mask, box: base.box, key: id, coverage: base.coverage };
  })();
  prepared.set(id, job);
  job.then(prep => {
    pixels.set(id, prep.frame.width * prep.frame.height * 3);
    trimCache(id);
  }, () => prepared.delete(id));
  return job;
}

function trimCache(keep) {
  let total = 0;
  for ( const v of pixels.values() ) total += v;
  for ( const key of [...prepared.keys()] ) {
    if ( total <= MAX_PIXELS ) break;
    if ( key === keep || !pixels.has(key) ) continue;
    total -= pixels.get(key);
    pixels.delete(key);
    prepared.delete(key);
  }
}

export function innerShadow(prep) {
  if ( prep.shadow ) return prep.shadow;
  const { width, height } = prep.mask;
  const blur = Math.max(2, Math.round(Math.min(prep.box.w, prep.box.h) * 0.06 * prep.scale));
  const outside = makeCanvas(width, height);
  let ctx = outside.getContext("2d");
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, width, height);
  ctx.globalCompositeOperation = "destination-out";
  ctx.drawImage(prep.mask, 0, 0);
  const soft = makeCanvas(width, height);
  ctx = soft.getContext("2d");
  if ( "filter" in ctx ) {
    ctx.filter = `blur(${blur}px)`;
    ctx.drawImage(outside, 0, 0);
    ctx.filter = "none";
  }
  else ctx.drawImage(outside, 0, 0);
  ctx.globalCompositeOperation = "destination-in";
  ctx.drawImage(prep.mask, 0, 0);
  prep.shadow = soft;
  return soft;
}
