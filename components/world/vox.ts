import * as THREE from "three";

// Greys do the building; the four colours are status LEDs.
export const C = {
  w: "#dcdcdc", g1: "#a8a8a8", g2: "#7b7b7b", g3: "#585858", g4: "#3d3d3d", g5: "#282828", k: "#141414",
  r: "#ee3b28", y: "#fdb813", g: "#35b558", b: "#2f80ed",
} as const;

export const LEDS = [C.g, C.y, C.r, C.b];

// Per-box shader effects.
export const FX = { none: 0, led: 1, sign: 2, chase: 3, bar: 4, float: 5 } as const;

type Box = [x: number, y: number, z: number, w: number, h: number, d: number, color: string, fx: number, phase: number];

/** Seeded random, so the world is identical on every visit. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Collects axis-aligned boxes. Every coordinate is a minimum corner. */
export class Vox {
  boxes: Box[] = [];

  box(x: number, y: number, z: number, w: number, h: number, d: number, color: string, fx: number = 0, phase = 0) {
    this.boxes.push([x, y, z, w, h, d, color, fx, phase]);
    return this;
  }

  /** Pixel art facing +z. rows[0] is the top row; a space is empty. */
  sprite(rows: string[], pal: Record<string, string>, x: number, y: number, z: number, d: number, o: { s?: number; fx?: number } = {}) {
    const s = o.s ?? 1;
    rows.forEach((row, r) => {
      const top = y + (rows.length - 1 - r) * s;
      for (let i = 0; i < row.length; ) {
        const ch = row[i];
        let n = 1;
        // Boxes with an effect stay separate so each pixel can flicker alone.
        if (!o.fx) while (row[i + n] === ch) n++;
        if (pal[ch]) this.box(x + i * s, top, z, n * s, s, d, pal[ch], o.fx ?? 0, (i * 7.13 + r * 3.77) % 10);
        i += n;
      }
    });
    return this;
  }

  /** Flat stepped disc centred on cx, cz. */
  disc(cx: number, y: number, cz: number, r: number, h: number, color: string, step = 1) {
    for (let z = -r; z < r - 0.001; z += step) {
      const m = z + step / 2;
      const half = Math.round(Math.sqrt(Math.max(0, r * r - m * m)) / step) * step;
      if (half > 0) this.box(cx - half, y, cz + z, half * 2, h, step, color);
    }
    return this;
  }

  build(material: THREE.Material) {
    const n = this.boxes.length;
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const color = new Float32Array(n * 3);
    const fx = new Float32Array(n * 2);
    const mesh = new THREE.InstancedMesh(geo, material, n);
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    this.boxes.forEach(([x, y, z, w, h, d, col, f, p], i) => {
      m.makeScale(w, h, d).setPosition(x + w / 2, y + h / 2, z + d / 2);
      mesh.setMatrixAt(i, m);
      c.set(col).toArray(color, i * 3);
      fx[i * 2] = f;
      fx[i * 2 + 1] = p;
    });
    geo.setAttribute("iColor", new THREE.InstancedBufferAttribute(color, 3));
    geo.setAttribute("iFx", new THREE.InstancedBufferAttribute(fx, 2));
    mesh.frustumCulled = false; // visibility is handled per station
    return mesh;
  }
}

export function makeUniforms() {
  return {
    uTime: { value: 0 },
    uFocus: { value: new THREE.Vector2() },
    uRadius: { value: 50 },
    uBurst: { value: new THREE.Vector3(0, 0, 99) }, // x, z, age in seconds
  };
}

export function voxelMaterial(uniforms: ReturnType<typeof makeUniforms>) {
  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      attribute vec3 iColor;
      attribute vec2 iFx;
      uniform float uTime, uRadius;
      uniform vec2 uFocus;
      uniform vec3 uBurst;
      varying vec3 vColor;

      float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }

      void main() {
        vec3 at = instanceMatrix[3].xyz;
        float h = hash(at);
        vec2 home = (modelMatrix * vec4(at, 1.0)).xz;
        vec3 p = position;
        vec3 col = iColor;
        float lift = 0.0;

        if (iFx.x == 1.0) {
          col *= step(0.35, fract(uTime * (0.35 + h * 0.9) + iFx.y)) * 0.8 + 0.2;
        } else if (iFx.x == 2.0) {
          float beat = floor(uTime * 0.7 + h * 3.0);
          float roll = hash(vec3(beat, iFx.y, h));
          if (roll > 0.8) {
            float pick = fract(roll * 57.0);
            col = pick < 0.25 ? vec3(.933,.231,.157) : pick < 0.5 ? vec3(.992,.722,.075)
                : pick < 0.75 ? vec3(.208,.71,.345) : vec3(.184,.502,.929);
          }
        } else if (iFx.x == 3.0) {
          col = mix(col * 0.55, min(col * 1.5, vec3(1.0)), step(0.82, fract(iFx.y - uTime * 0.45)));
        } else if (iFx.x == 4.0) {
          p.y = (p.y + 0.5) * (0.66 + 0.34 * sin(uTime * 1.3 + iFx.y)) - 0.5;
        } else if (iFx.x == 5.0) {
          lift = sin(uTime * 0.8 + iFx.y) * 1.2;
        }

        // Boxes drop in and lock together as the camera reaches them.
        float t = 1.0 - smoothstep(uRadius - 9.0, uRadius, distance(home, uFocus) + h * 9.0);
        vec4 world = modelMatrix * instanceMatrix * vec4(p * t, 1.0);
        world.y += lift + (1.0 - t) * (1.0 - t) * 16.0;

        // Shockwave from a click.
        float ring = distance(home, uBurst.xy) - uBurst.z * 34.0;
        world.y += exp(-ring * ring / 14.0) * exp(-uBurst.z * 1.7) * 5.0;

        vec3 n = abs(normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal));
        vColor = col * dot(n * n, vec3(0.5, 1.0, 0.74));
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      void main() { gl_FragColor = vec4(vColor, 1.0); }`,
  });
}
