/* The power of the street and of the exchange's hall. Everything that is lit knows where it stands, and the lights are out between two
   points of the street, so a power cut costs one uniform and nothing is touched one by one. It goes from building to building. */
import * as THREE from './vendor/three.module.min.js';

const WAY = 1.1;      // seconds until the last building
const EVERYWHERE = 1e5;

/* edges: the borders between the buildings, from left to right */
export function createPower({ light, edges }) {
  const cut = { value: new THREE.Vector4(-EVERYWHERE, EVERYWHERE, 1, 1) };      // from, to, how much light there is between them, and how much outside
  /* without power: [how much of a colour is left, the brightest it may be]. By day the walls stay as they are. A lamp without power is grey */
  const LEFT = { wall: light ? [1, 1e4] : [0.4, 1e4], lamp: light ? [1, 0.4] : [0.8, 0.055], glow: [0, 0] }, left = Object.fromEntries(Object.entries(LEFT).map(([k, v]) => [k, { value: new THREE.Vector2(...v) }]));
  const at = [-EVERYWHERE, ...edges, EVERYWHERE], rooms = at.length - 1; let on = true, from = 0, steps = 0, clock = -1, step = -1;

  /* one function for all, so that they keep sharing their programs */
  function wire(shader) {
    shader.uniforms.powerCut = cut; shader.uniforms.powerLeft = left[this.userData.power];
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying float powerX;').replace('#include <fog_vertex>', `#include <fog_vertex>
      #if defined( USE_INSTANCING )
        powerX = ( modelMatrix * instanceMatrix * vec4( position, 1.0 ) ).x;
      #elif defined( POWER_WHOLE )
        powerX = modelMatrix[ 3 ].x;
      #else
        powerX = ( modelMatrix * vec4( position, 1.0 ) ).x;
      #endif`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float powerX; uniform vec4 powerCut; uniform vec2 powerLeft;').replace('#include <opaque_fragment>', `#include <opaque_fragment>
      float powerOn = powerX > powerCut.x && powerX < powerCut.y ? powerCut.z : powerCut.w, powerMax = max( gl_FragColor.r, max( gl_FragColor.g, gl_FragColor.b ) );
      vec3 powerDark = mix( vec3( powerMax ) * vec3( 0.8, 0.85, 1.15 ), gl_FragColor.rgb, powerLeft.y > 1.0 ? 1.0 : 0.3 ) * powerLeft.x * powerLeft.y / max( 0.001, powerLeft.y + powerMax );
      gl_FragColor.rgb = mix( powerDark, gl_FragColor.rgb, powerOn );`);
  }
  const whole = () => { cut.value.set(-EVERYWHERE, EVERYWHERE, on ? 1 : 0, on ? 1 : 0); clock = -1; };
  return {
    /* puts everything under root on the grid. A material with userData.power = 'own' has its own light, like a car */
    wire(root) {
      root.traverse((n) => { for (const m of n.material ? [n.material].flat() : []) {
        if (m.userData.wired || m.userData.power === 'own' || !(m.isMeshBasicMaterial || m.isMeshToonMaterial || m.isSpriteMaterial)) continue;
        m.userData.wired = true; m.userData.power ||= m.isSpriteMaterial ? 'glow' : m.isMeshToonMaterial ? 'wall' : 'lamp'; if (m.isSpriteMaterial) m.defines = { ...m.defines, POWER_WHOLE: '' }; m.onBeforeCompile = wire;
      } });
    },
    on: () => on,
    /* the lights go out (or on again) from the building at x outwards */
    set(yes, x, instant) {
      if (yes === on && clock < 0) return; const was = on ? 1 : 0; on = yes; if (instant) { whole(); return; } if (was === (on ? 1 : 0)) return;
      from = Math.max(0, at.findIndex((v, i) => x >= v && x < at[i + 1])); steps = Math.max(from, rooms - 1 - from) + 1; clock = 0; step = -1; cut.value.set(x, x, on ? 1 : 0, was);
    },
    /* true while it is on its way */
    step(dt) {
      if (clock < 0) return false; clock += dt; const k = Math.floor(clock / WAY * steps); if (k >= steps) { whole(); return true; }
      if (k !== step) { step = k; cut.value.x = at[Math.max(0, from - k)]; cut.value.y = at[Math.min(rooms, from + 1 + k)]; } return true;
    }
  };
}
