import * as THREE from "three";
import { play } from "@/lib/play";
import { stops, type StopId } from "@/lib/stops";
import { cubeCount, spots } from "./hotspots";
import { onLabel } from "./labels";
import { car, cube, palm, rack, sign, stations, type Part } from "./models";
import { C, FX, LEDS, Vox, makeUniforms, rng, voxelMaterial } from "./vox";

const RAIL = 20; // how far behind each stop the track runs

/** Floor text rectangles the dots must keep clear of at any one time. */
export const TEXT_SLOTS = 20;

const place = stops.slice(1);
const pts = [
  new THREE.Vector2(place[0].x - 80, place[0].z - RAIL),
  // The first leg starts at the sign, so the track passes behind it.
  ...place.flatMap((s, i) => {
    const next = place[i + 1];
    if (!next) return [new THREE.Vector2(s.x - RAIL, s.z - RAIL)];
    return next.x > s.x ? [new THREE.Vector2(next.x - RAIL, s.z - RAIL)] : [new THREE.Vector2(s.x - RAIL, next.z - RAIL)];
  }),
];
pts.push(new THREE.Vector2(pts[pts.length - 1].x + 90, pts[pts.length - 1].y));

const lengths = [0];
for (let i = 1; i < pts.length; i++) lengths.push(lengths[i - 1] + pts[i].distanceTo(pts[i - 1]));
const total = lengths[lengths.length - 1];

function along(d: number, out: THREE.Vector2) {
  const s = Math.min(total, Math.max(0, d));
  let i = 1;
  while (i < lengths.length - 1 && lengths[i] < s) i++;
  return out.lerpVectors(pts[i - 1], pts[i], (s - lengths[i - 1]) / (lengths[i] - lengths[i - 1]));
}

function distanceToTrack(x: number, z: number) {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const cx = Math.min(Math.max(x, Math.min(a.x, b.x)), Math.max(a.x, b.x));
    const cz = Math.min(Math.max(z, Math.min(a.y, b.y)), Math.max(a.y, b.y));
    best = Math.min(best, Math.hypot(x - cx, z - cz));
  }
  return best;
}

/** Builds parts into a hub and returns the ones that move. */
function assemble(parts: Part[], hub: THREE.Group, material: THREE.Material) {
  const moving: { group: THREE.Group; tick: NonNullable<Part["tick"]> }[] = [];
  for (const part of parts) {
    const g = new THREE.Group();
    if (part.at) g.position.set(...part.at);
    g.add(part.v.build(material));
    hub.add(g);
    if (part.tick) moving.push({ group: g, tick: part.tick });
  }
  return moving;
}

/** One stop on its own, for the case-study pages. */
export function createStation(id: StopId) {
  const scene = new THREE.Scene();
  const hub = new THREE.Group();
  const uniforms = makeUniforms();
  const material = voxelMaterial(uniforms);
  const moving = assemble(stations[id]?.() ?? [], hub, material);
  scene.add(hub);
  return {
    scene,
    uniforms,
    update(t: number) {
      uniforms.uTime.value = t;
      for (const m of moving) m.tick(m.group, t, 0.2);
    },
    dispose() {
      disposeMeshes(scene);
      material.dispose();
    },
  };
}

function disposeMeshes(scene: THREE.Scene) {
  scene.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); if (o instanceof THREE.InstancedMesh) o.dispose(); } });
}

type Live = { group: THREE.Group; tick?: Part["tick"]; stop: number };

export function createScene() {
  const scene = new THREE.Scene();
  const uniforms = makeUniforms();
  const material = voxelMaterial(uniforms);
  const live: Live[] = [];
  const hubs: THREE.Group[] = [];

  // Sign, hinged on its bottom edge
  const hinge = new THREE.Group();
  hinge.add(sign().build(material));
  scene.add(hinge);

  place.forEach((s, i) => {
    const hub = new THREE.Group();
    hub.position.set(s.x, 0, s.z);
    const parts = stations[s.id]?.() ?? [];
    const hidden = spots.find((c) => c.kind === "cube" && c.stop === s.id);
    if (hidden) {
      let size = 1;
      parts.push({ v: cube(), at: hidden.at, tick: (g, t) => {
        size += ((play.get().found.includes(hidden.id) ? 0 : 1) - size) * 0.15;
        g.scale.setScalar(Math.max(0.001, size));
        g.rotation.y = t * 1.8;
        g.position.y = hidden.at[1] + Math.sin(t * 2.2) * 0.25 + (1 - size) * 6;
      } });
    }
    for (const g of assemble(parts, hub, material)) live.push({ ...g, stop: i + 1 });
    scene.add(hub);
    hubs.push(hub);
  });

  // Track
  const track = new Vox();
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const alongX = a.y === b.y;
    const len = a.distanceTo(b);
    for (let d = 0; d < len; d += 2) {
      if (alongX) track.box(a.x + d, 0, a.y - 1.9, 0.6, 0.12, 3.8, C.g5).box(a.x + d, 0.12, a.y - 1.3, 2, 0.15, 0.25, C.g3).box(a.x + d, 0.12, a.y + 1.1, 2, 0.15, 0.25, C.g3);
      else track.box(a.x - 1.9, 0, a.y + d, 3.8, 0.12, 0.6, C.g5).box(a.x - 1.3, 0.12, a.y + d, 0.25, 0.15, 2, C.g3).box(a.x + 1.1, 0.12, a.y + d, 0.25, 0.15, 2, C.g3);
    }
  }
  scene.add(track.build(material));

  // Everything between stops
  const filler = new Vox();
  const r = rng(2027);
  const last = place[place.length - 1];
  // Also keeps the ground under the opening text empty.
  const clear = (x: number, z: number, d: number) => !(x > -30 && x < 24 && z > 12 && z < 54) && place.every((s) => Math.max(Math.abs(s.x - x), Math.abs(s.z - z)) > d);
  for (let i = 0; i < 520; i++) {
    const u = r();
    const x = u * last.x + (r() - 0.5) * 130, z = u * last.z + (r() - 0.5) * 130;
    filler.box(x, 1 + r() * 9, z, 1.1, 1.1, 1.1, LEDS[Math.floor(r() * 4)], clear(x, z, 15) ? FX.float : 0, r() * 6.28);
    if (!clear(x, z, 21) || onLabel(x, z, 3)) filler.boxes.pop();
  }
  const used: [number, number][] = [];
  for (let i = 0; i < 1400 && used.length < 210; i++) {
    const u = r();
    const x = Math.round(u * last.x + (r() - 0.5) * 120), z = Math.round(u * last.z + (r() - 0.5) * 120);
    if (!clear(x, z, 23) || onLabel(x, z, 6) || distanceToTrack(x, z) < 6 || used.some(([a, b]) => Math.hypot(a - x, b - z) < 7)) continue;
    used.push([x, z]);
    const kind = r();
    if (kind < 0.26) palm(filler, x, z, 6 + Math.floor(r() * 6));
    else if (kind < 0.4) rack(filler, x - 2.5, z - 2.5, 4 + Math.floor(r() * 5), i);
    else if (kind < 0.6) {
      // chip
      filler.box(x - 1.6, 0.3, z - 1.6, 3.2, 0.7, 3.2, C.g4).box(x - 1.2, 1, z - 1.2, 0.4, 0.05, 0.4, C.w);
      for (let k = 0; k < 4; k++) filler.box(x - 1.3 + k * 0.75, 0, z + 1.6, 0.35, 0.5, 0.5, C.g1).box(x + 1.6, 0, z - 1.3 + k * 0.75, 0.5, 0.5, 0.35, C.g1);
    } else if (kind < 0.78) {
      // access point
      filler.box(x - 0.2, 0, z - 0.2, 0.4, 4, 0.4, C.g2).box(x - 1.2, 4, z - 1.2, 2.4, 0.6, 2.4, C.w).box(x + 0.6, 4.6, z - 0.9, 0.25, 1.6, 0.25, C.g3).box(x - 0.9, 4.6, z - 0.9, 0.25, 1.6, 0.25, C.g3).box(x - 0.2, 4.1, z + 1.2, 0.4, 0.3, 0.1, C.g, FX.led, r());
    } else {
      // switch
      filler.box(x - 2.6, 0, z - 1.3, 5.2, 1, 2.6, C.g3);
      for (let k = 0; k < 7; k++) filler.box(x - 2.2 + k * 0.64, 0.3, z + 1.3, 0.4, 0.4, 0.1, k % 3 ? C.g : C.y, FX.led, r());
    }
  }
  scene.add(filler.build(material));

  const cars = Array.from({ length: 6 }, (_, i) => {
    const g = new THREE.Group();
    // The gold set is the reward for finding every cube.
    g.add(car(i).build(material), car(i, true).build(material));
    scene.add(g);
    return g;
  });

  const text = Array.from({ length: TEXT_SLOTS }, () => new THREE.Vector4(1e5, 1e5, 1e5, 1e5));

  // Dot-matrix floor. Only the dots are drawn so floor text shows through from the page below.
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(260, 260).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: { uBurst: uniforms.uBurst, uText: { value: text } },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying vec2 vP; uniform vec3 uBurst; uniform vec4 uText[${TEXT_SLOTS}]; void main(){
        for (int i = 0; i < ${TEXT_SLOTS}; i++) if (vP.x > uText[i].x && vP.y > uText[i].y && vP.x < uText[i].z && vP.y < uText[i].w) discard;
        vec2 f = abs(fract(vP / 0.7) - 0.5);
        vec2 e = fwidth(vP / 0.7);
        vec2 m = 1.0 - smoothstep(vec2(0.24) - e * 0.5, vec2(0.24) + e * 0.5, f);
        float ring = distance(vP, uBurst.xy) - uBurst.z * 34.0;
        float glow = exp(-ring * ring / 10.0) * exp(-uBurst.z * 1.4);
        gl_FragColor = vec4(vec3(0.11 + glow * 0.5) , 1.0) * m.x * m.y; }`,
    }),
  );
  (floor.material as THREE.ShaderMaterial).premultipliedAlpha = true;
  floor.position.y = -0.02;
  scene.add(floor);

  let lastHead = 0;
  const a = new THREE.Vector2(), b = new THREE.Vector2();

  return {
    scene,
    uniforms,
    text,
    /** at: smoothed position on the route. raise: 0 sign flat, 1 sign standing. */
    update(t: number, at: number, progress: (stop: number) => number, raise: number, fx: number, fz: number) {
      uniforms.uTime.value = t;
      uniforms.uFocus.value.set(fx, fz);
      floor.position.x = fx;
      floor.position.z = fz;
      hinge.rotation.x = -(1 - raise) * (Math.PI / 2);
      hinge.position.z = (1 - raise) * 6.5;
      hubs.forEach((h) => { h.visible = Math.hypot(h.position.x - fx, h.position.z - fz) < 100; });
      for (const l of live) if (l.group.parent?.visible) l.tick!(l.group, t, progress(l.stop));

      // The train keeps pace with the reader and creeps along when they stop.
      const n = Math.max(0, at - 1);
      const i = Math.floor(n);
      const lead = (k: number) => lengths[Math.min(k + 1, lengths.length - 2)] - 22;
      const head = lead(i) + (lead(i + 1) - lead(i)) * (n - i) + Math.sin(t * 0.25) * 9;
      const gold = play.get().found.length >= cubeCount;
      const moved = head - lastHead;
      lastHead = head;
      cars.forEach((g, k) => {
        g.children[0].visible = !gold;
        g.children[1].visible = gold;
        along(head - k * 7 + 1.6, a);
        along(head - k * 7 - 1.6, b);
        g.position.set((a.x + b.x) / 2, gold ? Math.abs(Math.sin(t * 4 - k * 0.7)) * 0.8 : 0, (a.y + b.y) / 2);
        g.rotation.y = -Math.atan2(a.y - b.y, a.x - b.x);
      });
      return moved;
    },
    dispose() {
      disposeMeshes(scene);
      material.dispose();
      (floor.material as THREE.Material).dispose();
    },
  };
}
