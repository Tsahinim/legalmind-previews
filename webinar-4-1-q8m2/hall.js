// The hall from the video, made spatial: one photograph plus its depth map rendered as a parallax surface.
// The cursor (or the phone's tilt) moves the viewpoint; scrolling opens the door and carries you through it.
import * as THREE from 'three';

const canvas = document.getElementById('gl');
const hero = document.querySelector('.hero');
const copy = document.querySelector('.hero-copy');
const cue = document.querySelector('.cue');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = () => innerWidth < 760;

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false }); }
catch (e) { document.documentElement.classList.add('no-gl'); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;

const L = new THREE.TextureLoader();
const sfx = small() ? '_m.webp' : '.webp';
const load = (src, srgb) => { const t = L.load(src); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t; };
const uni = {
  closed: { value: load('assets/img/hall_closed' + sfx, true) },
  opened: { value: load('assets/img/hall_open' + sfx, true) },
  dClosed: { value: load('assets/img/depth_closed.png') },
  dOpen: { value: load('assets/img/depth_open.png') },
  open: { value: 0 },      // 0 closed, 1 open
  zoom: { value: 1 },      // 1 = the whole hall
  glow: { value: 0 },      // teal light from the doorway
  mouse: { value: new THREE.Vector2() },
  focus: { value: new THREE.Vector2(0.275, 0.5) },   // the doorway, in image space (y from the bottom)
  cover: { value: new THREE.Vector2(1, 1) },         // how much of the image the screen shows
  shift: { value: new THREE.Vector2(0, 0) },         // where that window sits
  time: { value: 0 },
};

const mat = new THREE.ShaderMaterial({
  uniforms: uni,
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `
    varying vec2 vUv;
    uniform sampler2D closed, opened, dClosed, dOpen;
    uniform float open, zoom, glow, time;
    uniform vec2 mouse, focus, cover, shift;
    void main(){
      // the screen is a window onto the photograph: crop to cover, then zoom toward the doorway
      // as we zoom, the window glides so the doorway ends up in the middle of the screen
      float k = clamp((zoom - 1.0) / 2.0, 0.0, 1.0);
      vec2 c = mix(shift + 0.5 * cover, focus, k * k * (3.0 - 2.0 * k));
      vec2 uv = c + (vUv - 0.5) * cover / zoom;
      // parallax: near things (white in the depth map) move more than far ones; three refinement steps
      vec2 p = uv;
      for (int i = 0; i < 3; i++) {
        float d = mix(texture2D(dClosed, p).r, texture2D(dOpen, p).r, open);
        p = uv + mouse * (d - 0.55) * 0.028 / (zoom * zoom);   // the closer we get, the stiller the camera
      }
      vec3 a = texture2D(closed, p).rgb;
      vec3 b = texture2D(opened, p).rgb;
      vec3 col = mix(a, b, smoothstep(0.0, 1.0, open));
      // light from the doorway: a soft teal bloom that grows as the door opens
      vec2 q = (p - vec2(focus.x, 0.47)) * vec2(1.0, 0.55);
      float g = exp(-dot(q, q) * 22.0) * glow;
      col += vec3(0.55, 0.98, 0.92) * g * 0.9;
      col = mix(col, vec3(0.839, 0.922, 0.894), smoothstep(0.72, 0.97, glow));   // ends exactly on the colour of the next section
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }`
});
const scene = new THREE.Scene();
scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
const cam = new THREE.Camera();

const IMG = 2000 / 1125;
function layout() {
  const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;   // on a phone the picture box ends where the text begins
  renderer.setSize(w, h, false);
  const s = w / h;
  if (s > IMG) { uni.cover.value.set(1, IMG / s); }      // wide screen: crop top and bottom
  else { uni.cover.value.set(s / IMG, 1); }              // tall screen: crop the sides
  const c = uni.cover.value;
  // keep the doorway in view: on a phone the window is centred on the door, on a desktop on the hall
  const fx = small() ? 0.3 : 0.5;
  uni.shift.value.set(Math.min(1 - c.x, Math.max(0, fx - c.x / 2)), (1 - c.y) * 0.62);
}
addEventListener('resize', layout); layout();

const m = { x: 0, y: 0, tx: 0, ty: 0 };
addEventListener('pointermove', e => { m.tx = e.clientX / innerWidth * 2 - 1; m.ty = 1 - e.clientY / innerHeight * 2; }, { passive: true });
addEventListener('deviceorientation', e => {
  if (e.gamma == null) return;
  m.tx = Math.max(-1, Math.min(1, e.gamma / 20)); m.ty = Math.max(-1, Math.min(1, (45 - e.beta) / 25));
}, { passive: true });

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (p, a, b) => { const t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t); };
const prog = () => { const r = hero.getBoundingClientRect(); return clamp(-r.top / r.height); };
const t0 = performance.now();

let sp = 0, last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05); last = now;
  sp += ((reduce ? 0 : prog()) - sp) * Math.min(1, dt * 7);
  // idle drift keeps the hall alive even without a mouse
  const t = now / 1000, idle = reduce ? 0 : 1;
  const still = 1;
  m.x += ((m.tx + Math.sin(t * 0.35) * 0.25 * idle) * still - m.x) * 0.05;
  m.y += ((m.ty + Math.cos(t * 0.28) * 0.15 * idle) * still - m.y) * 0.05;
  uni.mouse.value.set(m.x, m.y);
  uni.time.value = t;

  // the door opens by itself, once, shortly after the page appears; scrolling is ordinary scrolling
  // the door breathes: it opens, stays open a while, closes gently, and opens again (a 10-second cycle)
  const ct = ((now - t0) / 1000 - 0.9 + 100) % 10;
  const ot = reduce ? 1 : (ease(ct, 0, 2.3) - ease(ct, 6.5, 8.6));
  uni.open.value = ot;
  uni.glow.value = ot * 0.42;
  // a gentle push toward the door as the first screen scrolls away
  uni.zoom.value = 1 + ease(sp, 0.0, 1.0) * 0.18;
  uni.focus.value.set(0.272, 0.46);
  renderer.render(scene, cam);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
