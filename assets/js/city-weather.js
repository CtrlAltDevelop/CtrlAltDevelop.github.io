/* The rain, the wet street and the light in the air of the city (city.js). Everything here runs on the graphics card:
   the page only passes the time and where the camera is. */
import * as THREE from './vendor/three.module.min.js';

const DROPS = { full: 1500, small: 700 };

/* thin upright sheets that fall and wrap round the camera, so the rain has no edge */
export function createRain({ color, alpha, small }) {
  const count = small ? DROPS.small : DROPS.full, seeds = new Float32Array(count * 4).map(() => Math.random());
  const geometry = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(1, 1);
  geometry.index = quad.index; geometry.setAttribute('position', quad.attributes.position); geometry.setAttribute('uv', quad.attributes.uv);
  geometry.setAttribute('seed', new THREE.InstancedBufferAttribute(seeds, 4)); geometry.instanceCount = count;
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { time: { value: 0 }, eye: { value: 0 }, color: { value: new THREE.Color(color) }, alpha: { value: alpha } },
    vertexShader: `
      attribute vec4 seed; uniform float time, eye; varying float fade;
      void main() {
        float w = 22.0, h = 8.5, y = mod(seed.y * h - time * (7.0 + seed.w * 4.0), h);
        float x = eye + mod(seed.x * w - eye - (h - y) * 0.06, w) - w * 0.5, z = mix(-1.1, 4.6, seed.z);
        vec3 p = vec3(x + position.x * 0.011 - position.y * 0.02, y + position.y * (0.24 + seed.w * 0.2), z);
        fade = uv.y * (0.45 + 0.55 * seed.w);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 color; uniform float alpha; varying float fade;
      void main() { gl_FragColor = vec4(color, alpha * fade);
      #include <colorspace_fragment>
      }`
  });
  const mesh = new THREE.Mesh(geometry, material); mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.raycast = () => {};
  return { mesh, step(time, eye) { material.uniforms.time.value = time; material.uniforms.eye.value = eye; } };
}

/* The street is a mirror with rings on it. The city is drawn upside down into a picture first (city.js, mirror),
   and the ground shows that picture at the same place on the screen, pushed about by the rings of the drops. */
export function createStreet({ width, road, walk, line, fog, near, far, shine }) {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      mirror: { value: null }, size: { value: new THREE.Vector2(1, 1) }, time: { value: 0 }, shine: { value: shine }, near: { value: near }, far: { value: far },
      road: { value: new THREE.Color(road) }, walk: { value: new THREE.Color(walk) }, line: { value: new THREE.Color(line) }, fog: { value: new THREE.Color(fog) }
    },
    vertexShader: 'varying vec3 at; varying float deep; void main() { vec4 p = modelMatrix * vec4(position, 1.0); at = p.xyz; vec4 q = viewMatrix * p; deep = -q.z; gl_Position = projectionMatrix * q; }',
    fragmentShader: `
      uniform sampler2D mirror; uniform vec2 size; uniform float time, shine, near, far; uniform vec3 road, walk, line, fog; varying vec3 at; varying float deep;
      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      /* one ring in every cell: it starts at a random point, grows and dies */
      vec3 rings(vec2 p, float turn) {
        vec2 cell = floor(p); float r = hash(cell + turn), beat = time * 0.9 + r * 7.0, age = fract(beat); vec2 c = vec2(hash(cell + floor(beat) + turn), hash(cell + floor(beat) * 1.7 + 3.1)) * 0.5 + 0.25;
        vec2 d = fract(p) - c; float l = length(d), ring = smoothstep(0.045, 0.0, abs(l - age * 0.26)) * (1.0 - age);
        return vec3(d / max(l, 0.001) * ring, ring);
      }
      void main() {
        float path = 1.0 - smoothstep(1.27, 1.3, at.z), kerb = smoothstep(0.05, 0.03, abs(at.z - 1.32));
        vec3 base = mix(road, walk, path);
        vec2 slab = abs(fract(at.xz * vec2(1.1, 1.1)) - 0.5); base *= 1.0 - path * 0.16 * smoothstep(0.485, 0.495, max(slab.x, slab.y));
        base = mix(base, line, kerb * 0.45);
        base = mix(base, line, 0.5 * smoothstep(0.06, 0.045, abs(at.z - 3.6)) * step(0.45, fract(at.x * 0.42)));
        vec3 a = rings(at.xz * 2.3, 0.0), b = rings(at.xz * 3.7 + 9.0, 5.0), hit = a + b * 0.7;
        float pool = smoothstep(0.42, 0.66, noise(at.xz * vec2(0.55, 1.3) + 4.0)), wet = mix(0.3, 0.86, pool) * shine;
        vec2 uv = gl_FragCoord.xy / size + hit.xy * 0.012 + (noise(at.xz * 9.0) - 0.5) * 0.006 * (1.0 - pool);
        vec3 seen = vec3(0.0); float blur = mix(0.02, 0.004, pool);
        for (int i = -2; i <= 2; i++) seen += texture2D(mirror, uv + vec2(0.0, float(i) * blur)).rgb;
        vec3 c = mix(base, seen / 5.0, wet) + line * hit.z * 0.12;
        gl_FragColor = vec4(mix(c, fog, smoothstep(near, far, deep)), 1.0);
        #include <colorspace_fragment>
      }`
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, 34).rotateX(-Math.PI / 2), material); mesh.position.set(width / 2 - 30, 0, -10); mesh.raycast = () => {};
  return { mesh, uniforms: material.uniforms };
}

/* a soft round light, one texture for every lamp, sign and headlight */
export function createGlow() {
  const n = document.createElement('canvas'); n.width = n.height = 128; const g = n.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const map = new THREE.CanvasTexture(n), kept = new Map();
  return (color, size, strength) => {
    const k = color + strength; if (!kept.has(k)) kept.set(k, new THREE.SpriteMaterial({ map, color, opacity: strength, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    const s = new THREE.Sprite(kept.get(k)); s.scale.setScalar(size); s.raycast = () => {}; return s;
  };
}
