// Small low poly parts for the town and for the models in the lessons. Everything that does not move becomes one mesh.
import * as T from "../vendor/three.js";
export { T };
export const calm = matchMedia("(prefers-reduced-motion:reduce)");
export const isNight = () => document.documentElement.dataset.theme === "dark";
// the copy inside Kuzgun has a sunset instead of a blue night (okul/site/css/dusk.css)
export const isDusk = () => getComputedStyle(document.documentElement).getPropertyValue("--night").trim() === "dusk";
export const rand = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), C = new T.Color();
export const box = (w, h, d) => new T.BoxGeometry(w, h, d), cyl = (a, b, h, n = 10, open = false) => new T.CylinderGeometry(a, b, h, n, 1, open), cone = (r, h, n = 8) => new T.ConeGeometry(r, h, n), ball = (r, d = 1) => new T.IcosahedronGeometry(r, d), dome = (r, n = 14) => new T.SphereGeometry(r, n, 7, 0, Math.PI * 2, 0, Math.PI / 2);
// a roof: triangle in front, the ridge runs along x
export const prism = (w, h, d) => { const a = w / 2, b = d / 2, p = [-a, 0, b, a, 0, b, a, h, 0, -a, 0, b, a, h, 0, -a, h, 0, a, 0, -b, -a, 0, -b, -a, h, 0, a, 0, -b, -a, h, 0, a, h, 0, -a, 0, -b, -a, 0, b, -a, h, 0, a, 0, b, a, 0, -b, a, h, 0, -a, 0, -b, a, 0, -b, a, 0, b, -a, 0, -b, a, 0, b, -a, 0, b]; const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); return g; };
// flat shape in the x y plane with a thickness
export const slab = (points, depth, hole) => { const s = new T.Shape(points.map(([a, b]) => new T.Vector2(a, b))); if (hole) s.holes.push(new T.Path(hole.map(([a, b]) => new T.Vector2(a, b)))); return new T.ExtrudeGeometry(s, { depth, bevelEnabled: false }); };
export const lit = () => new T.MeshLambertMaterial({ vertexColors: true });
export const glowing = (c, o = {}) => new T.MeshBasicMaterial({ color: c, ...o });
export class Kit {
  constructor() { this.parts = []; }
  add(g, color, p = [0, 0, 0], r = [0, 0, 0], s = 1) {
    g = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(g.attributes)) if (k !== "position") g.deleteAttribute(k);
    const k = typeof s === "number" ? [s, s, s] : s; g.applyMatrix4(M.compose(new T.Vector3(...p), Q.setFromEuler(E.set(...r)), new T.Vector3(...k)));
    const n = g.attributes.position.count, a = new Float32Array(n * 3); C.set(color); for (let i = 0; i < n; i++) a.set([C.r, C.g, C.b], i * 3);
    g.setAttribute("color", new T.BufferAttribute(a, 3)); this.parts.push(g); return this;
  }
  raw(g) { this.parts.push(g); return this; }
  geometry() { const g = T.mergeGeometries(this.parts); g.computeVertexNormals(); this.parts.forEach((x) => x.dispose()); this.parts = []; return g; }
  mesh(mat = lit(), shadow = true) { const m = new T.Mesh(this.geometry(), mat); m.castShadow = m.receiveShadow = shadow; return m; }
}
// small round clouds of smoke or steam that rise from one place
export function puffs(n, color, size = 0.22) {
  const m = new T.InstancedMesh(ball(size, 1), new T.MeshLambertMaterial({ color }), n), o = new T.Object3D(); m.frustumCulled = false;
  return { mesh: m, update(t, at, drift = [0.5, 0], rise = 1.9) { for (let i = 0; i < n; i++) { const k = (t * 0.22 + i / n) % 1; o.position.set(at[0] + k * k * drift[0] * 2 + Math.sin(i * 9 + k * 5) * 0.08, at[1] + k * rise, at[2] + k * k * drift[1] * 2); o.scale.setScalar(Math.sin(Math.min(1, k * 1.15) * Math.PI) * (0.6 + k) + 0.001); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.instanceMatrix.needsUpdate = true; } };
}
export const canGL = (() => { let v = null; return () => { if (v === null) { try { const c = document.createElement("canvas"); const g = c.getContext("webgl2"); v = !!g; g?.getExtension("WEBGL_lose_context")?.loseContext(); } catch { v = false; } } return v; }; })();
// Some devices (the iPhone simulator for one) answer every soft shadow question with "dark", then the whole island lies in shade. One pixel tells it, those devices get the simple shadow
let soft; export function shadows() {
  if (soft !== undefined) return soft ? T.PCFShadowMap : T.BasicShadowMap; soft = true;
  try { const c = document.createElement("canvas"); c.width = c.height = 1; const g = c.getContext("webgl2"); if (!g) return T.PCFShadowMap; const p = g.createProgram(), add = (k, t) => { const x = g.createShader(k); g.shaderSource(x, "#version 300 es\nprecision highp float;precision highp sampler2DShadow;" + t); g.compileShader(x); g.attachShader(p, x); };
    add(g.VERTEX_SHADER, "void main(){gl_Position=vec4(0.,0.,0.,1.);gl_PointSize=4.;}"); add(g.FRAGMENT_SHADER, "uniform sampler2DShadow s;out vec4 o;void main(){o=vec4(texture(s,vec3(.5,.5,.5)),0.,0.,1.);}"); g.linkProgram(p); g.useProgram(p);
    g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.DEPTH_COMPONENT32F, 1, 1, 0, g.DEPTH_COMPONENT, g.FLOAT, new Float32Array([1])); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE], [g.TEXTURE_COMPARE_FUNC, g.LEQUAL]]) g.texParameteri(g.TEXTURE_2D, k, v);
    g.drawArrays(g.POINTS, 0, 1); const o = new Uint8Array(4); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, o); soft = !(o[3] === 255 && o[0] < 128); g.getExtension("WEBGL_lose_context")?.loseContext(); } catch { /* keep the soft one */ }
  return soft ? T.PCFShadowMap : T.BasicShadowMap;
}
