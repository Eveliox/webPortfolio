import type { Group } from "three";
import type { StopId } from "@/lib/stops";
import { OVERLAP_KM, STEP_MS, papers, play, questions, traceStep } from "@/lib/play";
import { lineZ } from "./hotspots";
import { FIU, FSU } from "./logos";
import { C, FX, LEDS, Vox, rng } from "./vox";

/** A static mesh, or a moving one. `p` runs 0 → 1 while its section scrolls by. */
export type Part = { v: Vox; at?: [number, number, number]; tick?: (g: Group, t: number, p: number) => void };

const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const smooth = (a: number, b: number, n: number) => {
  const t = clamp((n - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/* ---------- shared props ---------- */

/** Server rack. `side` turns the doors from +z to +x. */
export function rack(v: Vox, x: number, z: number, units: number, seed: number, side = false) {
  const r = rng(seed);
  // a = across the door, o = distance out of the door
  const face = (a: number, y: number, o: number, w: number, h: number, d: number, c: string, fx = 0, ph = 0) =>
    side ? v.box(x + 5 + o, y, z + 5 - a - w, d, h, w, c, fx, ph) : v.box(x + a, y, z + 5 + o, w, h, d, c, fx, ph);
  v.box(x, 0, z, 5, units + 1, 5, C.g4);
  for (let i = 0; i < units; i++) {
    const kind = r();
    const y = 0.55 + i;
    face(0.35, y, 0, 4.3, 0.82, 0.3, kind < 0.3 ? C.g5 : kind < 0.75 ? C.g3 : C.g2);
    if (kind < 0.3) {
      // patch panel
      for (let k = 0; k < 7; k++) if (r() > 0.3) face(0.6 + k * 0.56, y + 0.25, 0.3, 0.3, 0.3, 0.18, LEDS[Math.floor(r() * 4)]);
    } else if (kind < 0.75) {
      const n = 1 + Math.floor(r() * 3);
      for (let k = 0; k < n; k++) face(0.65 + k * 0.6, y + 0.25, 0.3, 0.34, 0.34, 0.14, r() > 0.2 ? C.g : LEDS[Math.floor(r() * 4)], FX.led, r());
      face(3.1, y + 0.3, 0.3, 1.2, 0.2, 0.1, C.k);
    } else {
      // drive bays
      for (let k = 0; k < 5; k++) face(0.6 + k * 0.8, y + 0.12, 0.3, 0.6, 0.56, 0.12, C.g5);
      face(4.35, y + 0.3, 0.3, 0.24, 0.24, 0.14, C.b, FX.led, r());
    }
  }
}

export function person(v: Vox, x: number, z: number, shirt: string, legs: string, hat: string) {
  v.box(x, 0, z, 0.8, 1.8, 0.9, legs).box(x + 1.2, 0, z, 0.8, 1.8, 0.9, legs);
  v.box(x, 1.8, z - 0.1, 2, 2, 1.1, shirt);
  v.box(x - 0.6, 2.2, z, 0.6, 1.6, 0.8, shirt).box(x + 2, 3, z, 0.6, 1.8, 0.8, shirt);
  v.box(x + 2, 4.8, z, 0.6, 0.6, 0.8, C.y);
  v.box(x + 0.2, 3.8, z - 0.2, 1.6, 1.3, 1.4, C.w);
  v.box(x + 0.1, 5.1, z - 0.3, 1.8, 0.7, 1.6, hat).box(x + 0.2, 5.1, z + 1.3, 1.6, 0.3, 0.6, hat);
}

export function palm(v: Vox, x: number, z: number, h: number) {
  for (let i = 0; i < h; i++) v.box(x + Math.floor(i / 4) * 0.4, i, z, 0.8, 1, 0.8, i % 2 ? C.g3 : C.g2);
  const cx = x + Math.floor((h - 1) / 4) * 0.4;
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
    for (let i = 0; i < 4; i++)
      v.box(cx + dx * i * 1.1, h + (i === 0 ? 0.3 : 0.6 - i * 0.5), z + dz * i * 1.1, 1.1, 0.7, 1.1, C.g);
  v.box(cx - 0.4, h - 0.7, z + 0.7, 0.6, 0.6, 0.6, C.y);
}

function laptop(v: Vox, x: number, z: number, screen: string, ph = 0) {
  v.box(x, 0, z, 4, 0.4, 3, C.g1).box(x + 0.4, 0.4, z + 0.4, 3.2, 0.12, 1.3, C.g4);
  v.box(x, 0.4, z - 0.4, 4, 2.9, 0.4, C.g1).box(x + 0.25, 0.7, z, 3.5, 2.3, 0.08, C.k);
  v.box(x + 0.6, 1.6, z + 0.08, 2.8, 0.5, 0.06, screen, FX.led, ph);
}

function book(v: Vox, x: number, y: number, z: number, w: number, h: number, d: number, c: string) {
  v.box(x, y, z, w, 0.4, d, c).box(x, y + h - 0.4, z, w, 0.4, d, c).box(x, y + 0.4, z, 0.5, h - 0.8, d, c);
  v.box(x + 0.5, y + 0.4, z + 0.3, w - 0.9, h - 0.8, d - 0.6, C.w);
}

const FONT: Record<string, string[]> = {
  E: ["#####", "#    ", "#    ", "#### ", "#    ", "#    ", "#####"],
  V: ["#   #", "#   #", "#   #", "#   #", "#   #", " # # ", "  #  "],
  L: ["#    ", "#    ", "#    ", "#    ", "#    ", "#    ", "#####"],
  I: ["###", " # ", " # ", " # ", " # ", " # ", "###"],
  O: [" ### ", "#   #", "#   #", "#   #", "#   #", "#   #", " ### "],
};

/** Built standing up around its bottom edge so it can be laid flat and raised. */
export function sign() {
  const v = new Vox();
  const rows = Array.from({ length: 7 }, (_, r) => [..."EVELIO"].map((l) => FONT[l][r]).join(" "));
  const w = rows[0].length;
  const x0 = -(w + 6) / 2;
  v.box(x0, 0, 0, w + 6, 1, 3, C.g3).box(x0, 12, 0, w + 6, 1, 3, C.g3);
  v.box(x0, 1, 0, 1, 11, 3, C.g3).box(x0 + w + 5, 1, 0, 1, 11, 3, C.g3);
  // rack ears
  for (const y of [2, 10]) v.box(x0 + 0.3, y, 3, 0.4, 0.6, 0.1, C.k).box(x0 + w + 5.3, y, 3, 0.4, 0.6, 0.1, C.k);
  v.sprite(rows, { "#": C.g2 }, x0 + 3, 3, 0.5, 2, { fx: FX.sign });
  return v;
}

/* ---------- stations ---------- */

const about = (): Part[] => {
  const v = new Vox();
  for (let i = 0; i < 5; i++) rack(v, -7 + i * 5.4, -13, 13, 11 + i);
  for (let i = 0; i < 3; i++) rack(v, -14, -6.5 + i * 5.4, 11, 31 + i, true);
  // overhead cable tray
  v.box(-14, 17, -11.5, 34, 0.4, 0.4, C.g2).box(-14, 17, -9, 34, 0.4, 0.4, C.g2);
  for (let i = 0; i < 12; i++) v.box(-13 + i * 2.8, 17, -11.1, 0.4, 0.3, 2.1, C.g3);
  LEDS.forEach((c, i) => v.box(-14, 17.4, -10.9 + i * 0.5, 34, 0.35, 0.35, c));
  for (let i = 0; i < 5; i++) v.box(-5 + i * 5.4, 14, -10.9 + (i % 4) * 0.5, 0.35, 3.4, 0.35, LEDS[i % 4]);
  // floor tiles, UPS, crash cart
  for (let x = -7; x < 14; x += 4) for (let z = -6; z < 10; z += 4) v.box(x, 0, z, 3.8, 0.12, 3.8, (x + z) % 8 ? "#161616" : "#1d1d1d");
  v.box(9, 0, 2, 3.6, 4, 4.5, C.g4).box(9.5, 2.6, 6.5, 1.4, 0.8, 0.1, C.g, FX.led, 0.2).box(11.4, 2.6, 6.5, 0.6, 0.6, 0.1, C.y);
  v.box(1, 0.6, 4, 5, 0.4, 3, C.g2).box(1.2, 2.8, 4, 4.6, 0.3, 3, C.g1).box(1.2, 0, 4.2, 0.3, 3, 0.3, C.g2).box(5.4, 0, 6.4, 0.3, 3, 0.3, C.g2);
  v.box(1.6, 3.1, 4.3, 3.8, 2.6, 0.3, C.g1).box(1.9, 3.4, 4.6, 3.2, 2, 0.06, C.k).box(2.1, 4.6, 4.66, 1.8, 0.25, 0.05, C.g).box(2.1, 4, 4.66, 1.1, 0.25, 0.05, C.g, FX.led, 0.6);
  person(v, -2.6, 5, C.b, C.g3, C.r);
  const sled = new Vox();
  sled.box(0, 0, 0, 4.2, 0.3, 6, C.g1).box(0, 0.3, 0, 0.2, 0.6, 6, C.g1).box(4, 0.3, 0, 0.2, 0.6, 6, C.g1).box(0, 0.3, 5.8, 4.2, 0.6, 0.2, C.g1);
  sled.box(0.3, 0.3, 0.3, 3.6, 0.12, 5.3, C.g).box(0.7, 0.42, 1.2, 1.2, 0.4, 1.2, C.g2).box(2.3, 0.42, 1.2, 1.2, 0.4, 1.2, C.g2);
  for (let i = 0; i < 4; i++) sled.box(0.6 + i * 0.8, 0.42, 3, 0.25, 0.5, 1.6, i % 2 ? C.y : C.k);
  return [{ v }, { v: sled, at: [4.2, 7.6, -13.2], tick: (g, t, p) => { g.position.z = -13.2 + 6 * smooth(-0.15, 0.35, p) + Math.sin(t) * 0.15; } }];
};

const education = (): Part[] => {
  const v = new Vox();
  // The real marks, voxel by voxel. FIU navy is lifted so it shows on black.
  const logo = (rows: string[], s: number, x: number, z: number, main: string, gold: string) => {
    const w = Math.max(...rows.map((r) => r.length)) * s;
    v.box(x - 0.6, 0, z - 0.8, w + 1.2, 1, 3.4, C.g4);
    v.sprite(rows, { "#": main, o: main }, x, 1, z, 1.5, { s });
    v.sprite(rows, { o: gold }, x, 1, z + 1.5, 0.35, { s });
  };
  logo(FIU, 0.235, -15.5, -4, "#1c4691", "#d8a02e");
  logo(FSU, 0.27, 1.5, -6, "#8f2f48", "#d9c493");
  book(v, -13, 0, 3, 8, 1.8, 6, C.b);
  book(v, -12.6, 1.8, 3.3, 7, 1.7, 5.4, C.y);
  laptop(v, 4, 5, C.g);
  person(v, -2, 6, "#1c4691", C.g3, C.y);
  person(v, 9.6, 3, "#8f2f48", C.g3, "#d9c493");
  palm(v, -18, -9, 12);
  const cap = new Vox();
  cap.box(-1.8, 0, -1.8, 3.6, 1.4, 3.6, C.g4).box(-3.6, 1.4, -3.6, 7.2, 0.5, 7.2, C.g3).box(-0.4, 1.9, -0.4, 0.8, 0.4, 0.8, C.y);
  cap.box(0.3, 1.9, -0.12, 3.5, 0.2, 0.25, C.y).box(3.7, -0.8, -0.12, 0.25, 2.9, 0.25, C.y).box(3.55, -1.8, -0.3, 0.55, 1.1, 0.6, C.y);
  return [{ v }, {
    v: cap, at: [-9.2, 3.6, 6],
    // Graduation: the cap goes up as you leave.
    tick: (g, t, p) => { const up = Math.sin(clamp((p - 0.3) * 1.6) * Math.PI); g.position.y = 3.6 + up * 11; g.rotation.y = up * 2.4; g.rotation.z = up * 0.3; },
  }];
};

const roofed = (): Part[] => {
  const v = new Vox();
  v.box(-9, 0, -8, 14, 6, 11, C.w).box(-3.4, 0, 3, 2.4, 4, 0.15, C.b).box(-7.6, 2, 3, 2.4, 2, 0.15, C.y).box(1.2, 2, 3, 2.4, 2, 0.15, C.y).box(5, 2, -4, 0.15, 2, 2.6, C.y);
  for (let i = 0; i < 6; i++) v.box(-9.4, 6 + i, -8.6 + i * 1.1, 14.8, 0.8, 12.2 - i * 2.2, C.g3);
  v.box(1.6, 9, -5, 2, 4.4, 2, C.g2).box(1.4, 13.4, -5.2, 2.4, 0.5, 2.4, C.g3);
  for (let y = 0; y < 8; y++) v.box(-6.2, 0.6 + y, 5.4 - y * 0.22, 2, 0.25, 0.3, C.y);
  v.box(-6.5, 0, 4.4, 0.3, 8.6, 0.4, C.y).box(-4.2, 0, 4.4, 0.3, 8.6, 0.4, C.y);
  // signed proposal
  v.box(8, 0, 4, 6, 8, 0.6, C.g2).box(8.4, 0.4, 4.6, 5.2, 7, 0.12, C.w).box(10, 7.6, 4.5, 2, 0.8, 0.5, C.g4);
  for (let k = 0; k < 4; k++) v.box(9, 6.2 - k * 0.9, 4.72, k % 2 ? 3 : 4, 0.3, 0.08, C.g1);
  // payments
  for (let i = 0; i < 5; i++) v.disc(-13, i * 0.55, 7, 1.6, 0.45, i % 2 ? "#d99a0c" : C.y, 0.5);
  person(v, -11, -1, C.r, C.b, C.y); person(v, 3, 8, C.g, C.g3, C.r);
  const parts: Part[] = [{ v }];
  // tiles go on column by column
  for (let c = 0; c < 7; c++) {
    const tiles = new Vox();
    for (let i = 0; i < 6; i++) tiles.box(0, i, -8.9 + i * 1.1, 2.08, 0.95, 12.8 - i * 2.2, c % 2 ? C.r : "#d63422");
    parts.push({ v: tiles, at: [-9.6 + c * 2.14, 6, 0], tick: (g, t, p) => { const k = smooth(-0.25 + c * 0.07, -0.05 + c * 0.07, p); g.visible = k > 0.01; g.position.y = 6 + (1 - k) * 9; } });
  }
  const sig = new Vox();
  for (let i = 0; i < 9; i++) sig.box(i * 0.36, 0.3 + (i % 3) * 0.25, 0, 0.4, 0.25, 0.1, C.b);
  parts.push({ v: sig, at: [9, 1.4, 4.74], tick: (g, t, p) => { g.scale.x = Math.max(0.01, smooth(0.25, 0.5, p)); } });
  // satellite and its scan line
  const sweep = (t: number) => -2 + Math.sin(t * 0.7) * 6.4;
  const sat = new Vox().box(-1.2, 0, -1.2, 2.4, 2, 2.4, C.w).box(-6, 0.8, -1.1, 4.4, 0.3, 2.2, C.b).box(1.6, 0.8, -1.1, 4.4, 0.3, 2.2, C.b).box(-0.6, -0.8, -0.6, 1.2, 0.8, 1.2, C.g2).box(0.6, 2, 0.6, 0.3, 1.2, 0.3, C.r);
  const scan = new Vox();
  for (let i = 0; i < 6; i++) scan.box(-0.15, 7.1 + i, -9 + i * 1.1, 0.3, 0.15, 1.2, C.g).box(-0.15, 7.1 + i, 2.9 - i * 1.1, 0.3, 0.15, 1.2, C.g).box(-0.15, 6.2 + i, 3.95 - i * 1.1, 0.3, 1, 0.12, C.g);
  parts.push({ v: sat, at: [0, 20, -2.5], tick: (g, t) => { g.position.x = sweep(t); } }, { v: scan, tick: (g, t) => { g.position.x = sweep(t); } });
  return parts;
};

const caley = (): Part[] => {
  const v = new Vox();
  const r = rng(5);
  [7, 10, 14, 9, 6].forEach((h, i) => {
    const x = -13 + i * 5.6;
    v.box(x, 0, -10, 4.4, h, 5, i % 2 ? C.g3 : C.g2).box(x - 0.2, h, -10.2, 4.8, 0.5, 5.4, C.g1);
    v.box(x + 1.5, 0, -5, 1.4, 1.6, 0.1, C.b);
    for (let y = 2.4; y < h - 1; y += 1.8) for (let k = 0; k < 3; k++) v.box(x + 0.5 + k * 1.25, y, -5, 0.85, 1, 0.1, r() > 0.3 ? C.y : C.g5, r() > 0.6 ? FX.led : 0, r());
  });
  // the phone that sends the campaign
  v.box(-9, 0, 1, 7, 12, 1.2, C.g4).box(-8.5, 1.4, 2.2, 6, 9.8, 0.15, C.k).box(-6.4, 0.5, 2.2, 1.8, 0.5, 0.15, C.g2);
  v.box(-8, 8.6, 2.35, 3.6, 1.5, 0.15, C.g2).box(-6.4, 6.4, 2.35, 3.4, 1.5, 0.15, C.b).box(-8, 4.2, 2.35, 2.8, 1.5, 0.15, C.g2).box(-6.8, 2, 2.35, 3.8, 1.5, 0.15, C.b);
  person(v, 2, 4, C.g, C.b, C.r); person(v, 7, 6, C.r, C.g3, C.g);
  const parts: Part[] = [{ v }];
  for (let i = 0; i < 6; i++) {
    const m = new Vox();
    m.box(0, 0.6, 0, 2.4, 1.6, 0.7, i % 3 ? C.b : C.g).box(0.3, 0, 0, 0.6, 0.6, 0.7, i % 3 ? C.b : C.g);
    for (let k = 0; k < 3; k++) m.box(0.45 + k * 0.6, 1.2, 0.7, 0.3, 0.3, 0.1, C.w);
    const tx = -13 + (i % 5) * 5.6 + 1;
    parts.push({ v: m, tick: (g, t) => { const k = (t * 0.22 + i / 6) % 1; g.position.set(-6 + (tx + 6) * k, 9 + Math.sin(k * Math.PI) * 8, 2 - 9 * k); g.scale.setScalar(Math.max(0.01, Math.min(1, k * 8, (1 - k) * 8))); } });
  }
  return parts;
};

const county = (): Part[] => {
  const v = new Vox();
  [4, 5, 4.4, 6, 7, 6.4, 8, 9.5, 11, 12.6].forEach((h, i) => {
    const x = -4 + i * 1.8;
    const forecast = i > 6;
    v.box(x, 0, -8, 1.3, h, 1.6, forecast ? C.y : C.g2, FX.bar, i * 0.6);
    v.box(x + 0.35, h + 1.2, -7.5, 0.6, 0.6, 0.6, forecast ? C.r : C.w);
  });
  v.box(-5, 0, -8.6, 19.5, 0.3, 3, C.g4);
  rack(v, 9, 1, 7, 77);
  person(v, 0, 6, C.y, C.g3, C.g); person(v, 4, 7.5, C.g, C.b, C.y); person(v, -5, 8, C.b, C.r, C.b);
  const parts: Part[] = [{ v }];
  // a stack of data layers
  [C.r, C.y, C.r].forEach((c, i) => {
    const s = new Vox();
    for (let k = -5; k <= 5; k++) { const w = 6 - Math.abs(k); s.box(-w, 0, k, w * 2, 1.4, 1, c); }
    parts.push({ v: s, at: [-10, 1 + i * 3, -1], tick: (g, t, p) => { g.position.y = 1 + i * (2.2 + 2 * smooth(0, 0.5, p)) + Math.sin(t * 1.2 + i) * 0.3; } });
  });
  return parts;
};

const init = (): Part[] => {
  const v = new Vox();
  v.disc(0, 0, -4, 8, 0.8, C.g4).disc(0, 0.8, -4, 6, 0.4, C.g3);
  for (let y = 0; y < 20; y += 2) v.box(-8, y, -7, 0.5, 2, 0.5, C.r).box(-6, y, -7, 0.5, 2, 0.5, C.r).box(-8, y, -5, 0.5, 2, 0.5, C.r).box(-6, y, -5, 0.5, 2, 0.5, C.r).box(-8, y, -7, 2.5, 0.4, 2.5, C.g2);
  v.box(-5.5, 14, -6.3, 2.4, 0.5, 1, C.g1);
  const shirts = [C.r, C.b, C.g, C.y];
  for (let i = 0; i < 10; i++) person(v, -12 + (i % 5) * 5.2 + (i > 4 ? 2 : 0), i > 4 ? 10 : 6, shirts[i % 4], shirts[(i + 1) % 4], shirts[(i + 2) % 4]);
  const k = new Vox();
  k.disc(0, 1, 0, 3, 2, C.g3).disc(0, 3, 0, 3, 3, C.w).disc(0, 6, 0, 3, 1.4, C.r).disc(0, 7.4, 0, 3, 6, C.w).disc(0, 13.4, 0, 3, 1, C.b);
  k.disc(0, 14.4, 0, 2, 2, C.r).box(-1, 16.4, -1, 2, 1.6, 2, C.r).box(-0.4, 18, -0.4, 0.8, 1.4, 0.8, C.r);
  k.box(-0.9, 9.4, 2.9, 1.8, 1.8, 0.4, C.b).box(-5, 0.6, -0.5, 2, 4, 1, C.r).box(3, 0.6, -0.5, 2, 4, 1, C.r).box(-0.5, 0.6, 3, 1, 4, 2, C.r);
  const f = new Vox();
  f.disc(0, -2, 0, 2, 2, C.y).box(-1, -4.5, -1, 2, 2.5, 2, C.r).box(-1.8, -1.6, 1.8, 1, 1.4, 1, C.r);
  const lift = (p: number) => Math.pow(clamp((p - 0.3) / 0.6), 2) * 70;
  return [{ v }, { v: k, at: [0, 0.6, -4], tick: (g, t, p) => { const y = lift(p); g.position.y = 0.6 + y; g.position.x = y > 0 && y < 6 ? Math.sin(t * 60) * 0.12 : 0; } },
    { v: f, at: [0, 0, -4], tick: (g, t, p) => { g.position.y = 1.4 + lift(p); g.visible = p > 0.24; g.scale.y = 1 + Math.sin(t * 30) * 0.3; } }];
};

const fiu = (): Part[] => {
  const v = new Vox();
  v.box(-11, 2, -11, 18, 11, 0.8, C.g4).box(-9, 0, -11, 0.8, 2, 0.8, C.g3).box(4, 0, -11, 0.8, 2, 0.8, C.g3);
  // SMPTE-style test card
  [C.w, C.y, C.b, C.g, C.r, "#2657b8", C.g3].forEach((c, i) => v.box(-10.3 + i * 2.38, 5, -10.2, 2.38, 7.4, 0.12, c));
  [C.g5, C.w, C.g4, C.g1, C.k].forEach((c, i) => v.box(-10.3 + i * 3.33, 2.7, -10.2, 3.33, 2.3, 0.12, c));
  for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) {
    const x = -11 + i * 3.6, z = -3 + r * 4.4;
    v.box(x, 1.2, z, 2.4, 0.4, 2, C.b).box(x, 1.6, z + 1.7, 2.4, 2, 0.4, C.b).box(x + 0.9, 0, z + 0.8, 0.5, 1.2, 0.5, C.g2);
  }
  v.box(9, 0, -10, 3.4, 4.4, 2.6, C.g3).box(8.7, 4.4, -10.2, 4, 0.4, 3, C.g1).box(9.4, 4.8, -9.4, 1.6, 0.3, 1, C.g, FX.led, 0.3).box(12, 4.8, -9, 0.2, 1.8, 0.2, C.g1);
  rack(v, 8.6, 1, 8, 91);
  v.box(-13.5, 0, -10.5, 1.8, 8, 1.8, C.g4).box(-13.2, 5.4, -8.7, 1.2, 1.2, 0.15, C.g2).box(-13.2, 2, -8.7, 1.2, 2.4, 0.15, C.g2);
  person(v, 9, 9, C.y, C.b, C.b);
  // ceiling projector
  const pr = new Vox();
  pr.box(-1.6, 0, -1.4, 3.2, 1.3, 2.8, C.w).box(-0.5, 0.3, -1.7, 1, 0.8, 0.3, C.b, FX.led, 0).box(-0.15, 1.3, -0.15, 0.3, 4, 0.3, C.g2);
  return [{ v }, { v: pr, at: [-2, 12.5, -1], tick: (g, t) => { g.rotation.y = Math.sin(t * 0.6) * 0.12; } }];
};

function pylon(v: Vox, x: number, z: number, c: string, turned = false) {
  for (let y = 0; y < 16; y += 2) {
    const h = 2.3 - y * 0.13;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) v.box(x + sx * h - 0.2, y, z + sz * h - 0.2, 0.4, 2, 0.4, C.g1);
    if (y % 4 === 0 && y) { v.box(x - h, y, z + h - 0.2, h * 2, 0.35, 0.35, C.g2).box(x + h - 0.2, y, z - h, 0.35, 0.35, h * 2, C.g2).box(x - h, y, z - h, h * 2, 0.35, 0.35, C.g2); }
  }
  for (const y of [11, 14.4]) {
    if (turned) v.box(x - 4, y, z - 0.3, 8, 0.5, 0.6, C.g1); else v.box(x - 0.3, y, z - 4, 0.6, 0.5, 8, C.g1);
    for (const s of [-3.8, 3.4]) if (turned) v.box(x + s, y - 0.9, z - 0.2, 0.4, 0.9, 0.4, c); else v.box(x - 0.2, y - 0.9, z + s, 0.4, 0.9, 0.4, c);
  }
}

const relay = (): Part[] => {
  const xs = [-15, -1, 13];
  const n = 18;
  const line = (z: number, c: string) => {
    const v = new Vox();
    xs.forEach((x) => pylon(v, x, z, c));
    for (const y of [10, 13.4]) for (const s of [-3.8, 3.4]) for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      v.box(xs[k] + (i / n) * 14, y - Math.sin(u * Math.PI) * 1.8, z + s, 14 / n, 0.22, 0.22, c, FX.chase, (k + u) * 0.8);
    }
    return v;
  };
  const near = () => play.get().km <= OVERLAP_KM;
  const moving = line(0, C.y);
  // arrows on the ground: this one slides
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) moving.box(-1 - 1.5 + i * 0.5, 0.05, s * (4.4 + i * 0.5) - 0.25, 3 - i, 0.25, 0.5, C.y);
  // overlap zone, one unit deep and stretched between the lines
  const zone = new Vox();
  for (let i = 0; i < 15; i++) zone.box(-14.5 + i * 1.9, 0.05, 0, 0.5, 0.25, 1, C.g, FX.chase, i / 15);
  const pin = new Vox();
  pin.box(-0.4, 0, -0.4, 0.8, 1.4, 0.8, C.g).box(-1, 1.4, -1, 2, 1, 2, C.g).box(-1.6, 2.4, -1.6, 3.2, 2.6, 3.2, C.g);
  pin.sprite(["    #", "   # ", "# #  ", " #   "], { "#": C.w }, -1.1, 2.8, 1.6, 0.12, { s: 0.45 });
  return [
    { v: line(-9, C.b) },
    { v: moving, tick: (g) => { g.position.z = lineZ(play.get().km); } },
    { v: zone, tick: (g) => { g.visible = near(); g.position.z = -8.6; g.scale.z = Math.max(0.01, lineZ(play.get().km) + 8.2); } },
    { v: pin, tick: (g, t) => { g.visible = near(); g.position.set(6, 15.5 + Math.abs(Math.sin(t * 2.4)) * 1.4, (lineZ(play.get().km) - 9) / 2); } },
  ];
};

/** Dark wall with a prompt, a search and a chart. Top left corner of the screen is -12.5, 14.5. */
function splunkWall(v: Vox, r: () => number, chart: number) {
  v.box(-13, 2, -12, 21, 13, 1, C.g4).box(-12.5, 2.5, -11, 20, 12, 0.15, C.k).box(-8, 0, -12, 1, 2, 1, C.g3).box(2, 0, -12, 1, 2, 1, C.g3);
  v.sprite(["##   ", " ##  ", "  ## ", " ##  ", "##   "], { "#": C.g }, -11.6, 10, -10.85, 0.2, { s: 0.75 });
  v.box(-7.4, 12.6, -10.85, 9, 0.5, 0.12, C.g1).box(-7.4, 11.7, -10.85, 6, 0.5, 0.12, C.b);
  v.box(4.8, 11.6, -10.85, 1.8, 1.6, 0.12, C.g);
  for (let i = 0; i < 22; i++) v.box(-11.8 + i * 0.86, 3.2, -10.85, 0.6, 1.2 + r() * chart, 0.3, i === 15 || i === 16 ? C.r : C.g, FX.bar, r() * 6);
}

const TAKEOVER = [C.y, C.r, C.r];
const soc = (): Part[] => {
  const v = new Vox();
  splunkWall(v, rng(3), 1.6);
  const xs = [-13, -4, 5];
  xs.forEach((x, i) => rack(v, x, 3, 7, 200 + i));
  v.box(-10, 0.05, 1.4, 18, 0.3, 0.4, C.g3);
  for (const x of [-10.7, -1.7, 7.3]) v.box(x, 0.05, 1.4, 0.4, 0.3, 2, C.g3);
  person(v, 11, 7, C.g, C.g3, C.b);
  const parts: Part[] = [{ v }];
  const lit = (i: number) => {
    const { trace } = play.get();
    if (traceStep(trace) <= i || !trace) return null;
    return trace.kind === "order" || trace.approved ? C.g : TAKEOVER[i];
  };
  for (let i = 0; i < 3; i++) for (const c of [null, C.g, C.y, C.r]) {
    const col = c ?? C.g4;
    // rack beacon, and the matching row of results on the wall
    parts.push({ v: new Vox().box(0.3, 8, 0.3, 4.4, 1.2, 4.4, col).box(-0.15, 0, 4.9, 0.3, 8, 0.4, col).box(4.85, 0, 4.9, 0.3, 8, 0.4, col), at: [xs[i], 0, 3], tick: (g) => { g.visible = lit(i) === c; } });
    if (c) parts.push({ v: new Vox().box(0, 0, 0, 1, 0.7, 0.2, c).box(1.5, 0, 0, [10, 8, 11][i], 0.7, 0.2, C.w).box(13.4, 0, 0, 3, 0.7, 0.2, c), at: [-10.8, 9 - i * 1.25, -10.85], tick: (g) => { g.visible = lit(i) === c; } });
  }
  const pulse = new Vox().box(-0.9, -0.9, -0.9, 1.8, 1.8, 1.8, C.w);
  parts.push({ v: pulse, tick: (g, t) => {
    const { trace } = play.get();
    const u = trace ? (performance.now() - trace.at) / STEP_MS : 9;
    g.visible = u < 3;
    if (!g.visible) return;
    const i = Math.floor(u), k = u - i;
    const from = i ? [xs[i - 1] + 2.5, 10.4, 5.5] : [-3, 9, -9];
    g.position.set(from[0] + (xs[i] + 2.5 - from[0]) * k, from[1] + (10.4 - from[1]) * k + Math.sin(k * Math.PI) * 3, from[2] + (5.5 - from[2]) * k);
    g.rotation.y = t * 4;
  } });
  return parts;
};

const rag = (): Part[] => {
  const v = new Vox();
  const r = rng(42);
  v.box(-12, 0, -11, 22, 15, 0.6, C.g5).box(-12, 0, -10.4, 0.6, 15, 3.4, C.g3).box(9.4, 0, -10.4, 0.6, 15, 3.4, C.g3);
  for (let s = 0; s < 5; s++) v.box(-11.4, s * 3.6, -10.4, 20.8, 0.5, 3.4, C.g3);
  for (let s = 0; s < 4; s++) for (let x = -11.2; x < 8.8; ) {
    const w = 0.6 + Math.floor(r() * 3) * 0.3;
    const h = 2 + r() * 0.9;
    const pick = r();
    if (pick > 0.08) v.box(x, s * 3.6 + 0.5, -10, w - 0.06, h, 2.6, pick > 0.55 ? LEDS[Math.floor(r() * 4)] : [C.g1, C.g2, C.w][Math.floor(r() * 3)]);
    x += w;
  }
  for (let i = 0; i < 9; i++) v.box(8 + (i % 2) * 0.3, i * 0.45, 2 + ((i * 7) % 3) * 0.2, 4, 0.4, 5, i % 3 ? C.w : C.g1);
  person(v, -11, 7, C.g, C.g3, C.b);
  const parts: Part[] = [{ v }];
  // Papers wait on the shelf until a question needs them.
  papers.forEach((_, i) => {
    const c = LEDS[i];
    const s = new Vox();
    s.box(0, 0, 0, 4.2, 5.6, 0.3, C.w).box(0.5, 4.4, 0.3, 1, 0.8, 0.1, c);
    for (let k = 0; k < 5; k++) s.box(0.5, 3.6 - k * 0.7, 0.3, k === 4 ? 1.8 : 3.2, 0.25, 0.08, k === i + 1 ? c : C.g1);
    let k = 0;
    parts.push({ v: s, tick: (g, t) => {
      const q = play.get().question;
      const slot = q === null ? -1 : (questions[q].sources as readonly number[]).indexOf(i);
      k += ((slot >= 0 ? 1 : 0) - k) * 0.07;
      const x0 = -10 + i * 5, x1 = slot >= 0 ? -8 + slot * 6 : g.position.x;
      g.position.set(k < 0.02 ? x0 : g.position.x + (x0 + (x1 - x0) * k - g.position.x) * 0.2, 7.9 + (2.4 - 7.9) * k + Math.sin(k * Math.PI) * 5 + Math.sin(t * 1.4 + i * 2) * 0.3 * k, -9.6 + k * 11);
      g.rotation.y = Math.sin(k * Math.PI) * 1.6;
      g.scale.setScalar(0.42 + k * 0.72);
    } });
  });
  const lens = new Vox();
  for (let a = 0; a < 20; a++) { const th = (a / 20) * Math.PI * 2; lens.box(Math.cos(th) * 3 - 0.45, Math.sin(th) * 3 - 0.45, 0, 0.9, 0.9, 0.9, C.g1); }
  for (let i = 0; i < 5; i++) lens.box(2.2 + i * 0.75, -3.2 - i * 0.75, 0, 1, 1, 0.9, C.r);
  parts.push({ v: lens, tick: (g, t) => { g.position.set(-2 + Math.sin(t * 0.55) * 6, 6.4 + Math.sin(t * 1.1) * 1.2, 5.6); } });
  return parts;
};

const alpaca = (): Part[] => {
  const v = new Vox();
  const r = rng(9);
  let y = 3;
  for (let i = 0; i < 12; i++) {
    const move = (r() - 0.4) * 3.6, h = Math.max(0.8, Math.abs(move)), c = move > 0 ? C.g : C.r, x = -12 + i * 2.1;
    y = clamp(y + move / 2, 2, 9);
    v.box(x, y, -11, 1.4, h, 1.4, c).box(x + 0.55, y - 1.2, -10.45, 0.3, h + 2.4, 0.3, c);
    y = clamp(y + move / 2, 2, 9);
  }
  v.box(-13, 0, -11.4, 26, 0.3, 2.2, C.g4);
  // kill switch
  v.box(5.6, 0, 5, 5.4, 2.2, 5.4, C.y);
  for (let i = 0; i < 3; i++) v.box(5.9 + i * 1.8, 0.4, 10.4, 0.9, 1.4, 0.05, C.k);
  v.disc(8.3, 2.2, 7.7, 2, 0.4, C.g4, 0.5);
  // order belt into the paper broker
  v.box(-13.5, 0.8, 8.4, 16, 0.5, 2.6, C.g3).box(1.4, 0, 7.6, 3.6, 4.6, 4.2, C.g2).box(1.2, 4.6, 7.4, 4, 0.4, 4.6, C.g1).box(-14.6, 0, 7.6, 2.4, 5.4, 4.2, C.g2).box(-12.2, 3.2, 8.4, 0.1, 1.2, 2.6, C.b);
  for (let i = 0; i < 4; i++) v.box(-11 + i * 3.6, 0, 9.3, 0.5, 0.8, 0.8, C.g2);
  const btn = new Vox().disc(0, 0, 0, 1.6, 1.2, C.r, 0.5);
  const a = new Vox();
  for (const x of [-4, 2.6]) for (const z of [-2.4, 0.8]) a.box(x, 0, z, 1.6, 4, 1.6, C.g1).box(x, 0, z, 1.6, 0.6, 1.7, C.g3);
  a.box(-5, 4, -3, 10, 5.6, 6, C.w).box(-4.4, 9.6, -2.4, 8.8, 0.7, 4.8, C.w).box(-5.6, 5, -2.4, 0.6, 3.8, 4.8, C.w).box(-6.6, 7, -0.8, 1.2, 1.8, 1.6, C.g1);
  const h = new Vox();
  h.box(0, 0, -1.6, 3.2, 8, 3.2, C.w).box(-0.2, 1.4, -1.8, 3.6, 1.2, 3.6, C.r).box(0.4, 0, 1.8, 1, 1.4, 0.3, C.r);
  h.box(-0.3, 8, -2, 4, 3.4, 4, C.w).box(3.7, 8.2, -1.3, 1.6, 1.8, 2.6, C.g1).box(5.3, 9.3, -0.5, 0.1, 0.4, 1, C.k);
  h.box(2.2, 9.8, 2, 0.8, 0.8, 0.12, C.k).box(3.7, 10.2, 0.9, 0.1, 0.7, 0.6, C.k).box(0.4, 11.4, -1.9, 0.9, 1.8, 0.9, C.g1).box(0.4, 11.4, 1, 0.9, 1.8, 0.9, C.g1).box(1.4, 11.4, -1, 2, 0.8, 2, C.w);
  // Orders only move while the switch is up.
  let run = 0, before = 0;
  const parts: Part[] = [];
  for (let i = 0; i < 5; i++) for (const live of [true, false]) parts.push({
    v: new Vox().box(-0.8, 0, -0.8, 1.6, 1.6, 1.6, live ? C.g : C.r).box(-0.4, 0.4, 0.8, 0.8, 0.8, 0.1, C.w),
    tick: (g, t) => {
      if (!i && live) { if (!play.get().halted) run += Math.min(0.1, Math.max(0, t - before)); before = t; }
      g.visible = play.get().halted !== live;
      g.position.set(-12.6 + ((run * 2.6 + i * 3) % 15), 1.3, 9.7);
    },
  });
  for (const on of [true, false]) parts.push({ v: new Vox().box(2.4, 5, 8.8, 1.6, 1.6, 1.6, on ? C.r : C.g), tick: (g, t) => { g.visible = play.get().halted === on && (!on || t % 0.8 < 0.55); } });
  return [{ v }, ...parts, { v: a, at: [-4, 0, -1] }, { v: h, at: [-1.4, 8, -1], tick: (g, t) => { g.rotation.z = Math.sin(t * 0.9) * 0.06; g.position.y = 8 + Math.sin(t * 1.8) * 0.12; } },
    { v: btn, at: [8.3, 2.6, 7.7], tick: (g) => { g.position.y += ((play.get().halted ? 1.7 : 2.6) - g.position.y) * 0.3; } }];
};

const campus = (): Part[] => {
  const v = new Vox();
  // panther
  for (const x of [-12, -4.6]) for (const z of [3, 5.6]) v.box(x, 0, z, 1.5, 3.8, 1.4, C.g3).box(x, 0, z, 2, 0.7, 1.5, C.g2);
  v.box(-12.6, 3.8, 2.8, 10, 3.6, 4.4, C.g3).box(-3.4, 5.4, 2.6, 4, 3.8, 4.8, C.g3).box(0.6, 5.6, 3.6, 1, 1.8, 2.8, C.g2).box(1.6, 6.8, 4.5, 0.1, 0.5, 1, C.r);
  v.box(-3.2, 9.2, 2.8, 1.2, 1.2, 1.2, C.g3).box(-3.2, 9.2, 6, 1.2, 1.2, 1.2, C.g3).box(0.6, 7.7, 3.4, 0.1, 0.7, 0.9, C.y).box(0.6, 7.7, 5.7, 0.1, 0.7, 0.9, C.y).box(-1, 7.6, 7.4, 0.9, 0.8, 0.1, C.y);
  v.box(-3.9, 4.6, 2.6, 0.9, 4, 4.9, C.b);
  for (let i = 0; i < 5; i++) v.box(-13.6 - i * 0.7, 6 + i * 1.1, 4.5, 1.1, 1.3, 1, C.g3);
  // browser window
  v.box(-3, 2, -10, 17, 12, 1, C.b).box(-2.5, 2.5, -9, 16, 9.4, 0.15, C.w);
  [C.r, C.y, C.g].forEach((c, i) => v.box(-2.3 + i * 1.1, 12.5, -9, 0.7, 0.8, 0.15, c));
  v.box(1.6, 12.5, -9, 11.6, 0.8, 0.15, C.g1).box(-1.8, 8.6, -8.85, 7, 1, 0.12, C.k).box(-1.8, 7.2, -8.85, 5, 0.5, 0.12, C.g1).box(-1.8, 5.2, -8.85, 3, 1.2, 0.12, C.b).box(1, 0, -10.4, 1, 2, 1.8, C.g3).box(9, 0, -10.4, 1, 2, 1.8, C.g3);
  palm(v, 11, 4, 9); palm(v, -10, -9, 11);
  const chat = new Vox();
  chat.box(0, 1, 0, 6, 3, 1, C.y).box(0.6, 0, 0, 1, 1, 1, C.y);
  for (let i = 0; i < 3; i++) chat.box(1.2 + i * 1.4, 2.2, 1, 0.8, 0.8, 0.12, C.k, FX.led, i * 0.25);
  const parts: Part[] = [{ v }, { v: chat, at: [1, 10.6, 5], tick: (g, t) => { g.position.y = 10.6 + Math.sin(t * 1.6) * 0.4; } }];
  // blocks sliding into the layout
  [C.r, C.y, C.g].forEach((c, i) => parts.push({ v: new Vox().box(0, 0, 0, 2, 2.6, 0.8, c), tick: (g, _t, p) => { const k = smooth(-0.35 + i * 0.1, 0.15 + i * 0.15, p); g.position.set(6.4 + i * 2.3, 4.4 + (1 - k) * 5, -8.85 + (1 - k) * 11); g.rotation.y = (1 - k) * 2; } }));
  return parts;
};

const data = (): Part[] => {
  const v = new Vox();
  v.box(-15, 2, -8.6, 30, 0.5, 2.6, C.g3);
  for (let x = -14; x < 15; x += 4) v.box(x, 0, -8, 0.5, 2, 0.5, C.g2).box(x, 0, -6.8, 0.5, 2, 0.5, C.g2);
  [C.b, C.r, C.y, C.g].forEach((c, i) => {
    const x = -11 + i * 7;
    v.box(x, 0, -10, 3.6, 9, 1.2, C.g4).box(x, 0, -6, 3.6, 2, 0.4, C.g4).box(x, 6, -8.8, 3.6, 3, 3.2, C.g3).box(x, 9, -10, 3.6, 0.6, 4.4, c);
    v.box(x + 0.6, 7, -5.6, 2.4, 0.9, 0.12, c, FX.led, i * 0.25);
  });
  // houses
  const house = (x: number, z: number, c: string, h: number) => {
    v.box(x, 0, z, 5.4, h, 5, C.w).box(x + 0.7, 0, z + 5, 1.3, 2.2, 0.1, c).box(x + 3, 1.2, z + 5, 1.5, 1.4, 0.1, C.b).box(x + 5.4, 1.2, z + 1.7, 0.1, 1.4, 1.5, C.y, FX.led, x);
    for (let i = 0; i < 3; i++) v.box(x - 0.5 + i, h + i * 0.8, z - 0.4, 6.4 - i * 2, 0.8, 5.8, c);
  };
  house(-13, 3, C.r, 4); house(-5, 3, C.b, 5.4); house(3, 3, C.g, 4.4);
  v.box(11, 0, 7, 0.4, 5, 0.4, C.g1).box(9.4, 3, 7.4, 3.6, 2.2, 0.3, C.r).box(10, 3.9, 7.7, 2.4, 0.4, 0.1, C.w);
  const parts: Part[] = [{ v }];
  for (let i = 0; i < 7; i++) {
    const bad = i === 3;
    const cubes = [C.g2, C.b, C.y, C.g].map((c) => new Vox().box(-0.8, 0, -0.8, 1.6, 1.6, 1.6, c));
    // One mesh per stage colour: only the current stage is shown.
    (bad ? [new Vox().box(-0.8, 0, -0.8, 1.6, 1.6, 1.6, C.r)] : cubes).forEach((c, s) => parts.push({
      v: c, tick: (g, t) => {
        const x = -15 + ((t * 2.4 + i * (30 / 7)) % 30);
        const stage = Math.min(3, Math.max(0, Math.floor((x + 9) / 7)));
        const fall = bad ? Math.max(0, x + 0.4) : 0;
        g.visible = bad ? fall < 3 : stage === s;
        g.position.set(bad ? Math.min(x, -0.4 + fall * 0.4) : x, Math.max(0, 2.5 - fall * fall * 0.8), -7.3 + fall * 1.6);
      },
    }));
  }
  return parts;
};

const security = (): Part[] => {
  const v = new Vox();
  const r = rng(3);
  splunkWall(v, r, 4);
  v.box(-7.4, 10.8, -10.85, 7.4, 0.5, 0.12, C.b);
  // water
  for (let i = 0; i < 80; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * 6.4, x = -8 + Math.cos(a) * q * 1.05, z = 5 + Math.sin(a) * q * 0.85; v.box(x, 0, z, 1 + r() * 1.4, 0.18, 0.35, C.b, FX.chase, r()); }
  // Nmap sweep
  v.disc(4, 0, 6, 5, 0.3, C.g5, 0.5);
  for (const q of [1.8, 3.2, 4.6]) for (let a = 0; a < q * 9; a++) { const th = (a / (q * 9)) * 6.283; v.box(4 + Math.cos(th) * q - 0.15, 0.3, 6 + Math.sin(th) * q - 0.15, 0.3, 0.15, 0.3, C.g); }
  for (let i = 0; i < 6; i++) { const a = r() * 6.28, q = 1.2 + r() * 3; v.box(4 + Math.cos(a) * q, 0.3, 6 + Math.sin(a) * q, 0.6, 0.6 + r() * 1.6, 0.6, i % 3 ? C.g : C.r, FX.led, r()); }
  // firewall
  for (let y = 0; y < 6; y++) for (let k = 0; k < 6; k++) { const z = -7 + k * 2.2 + (y % 2) * 1.1; v.box(11.4, y * 1.15, z, 1.9, 1, 2.05, (y + k) % 3 ? C.r : "#c22d1d"); }
  for (let k = 0; k < 13; k++) { const z = -6.6 + k; v.box(11.6, 6.9, z, 1.4, 1.6 + r() * 2.4, 0.8, C.y, FX.bar, r() * 6).box(11.9, 6.9, z + 0.2, 1.2, 0.8 + r(), 0.7, C.r, FX.bar, r() * 6); }
  const fin = new Vox();
  for (let i = 0; i < 5; i++) fin.box(-2 + i * 0.75 - (i > 3 ? 0.4 : 0), i * 0.9, -0.4, 4 - i * 0.85, 0.9, 0.8, C.g1);
  fin.box(-6, 0, -0.3, 1.2, 0.9, 0.6, C.g1).box(-6.4, 0.9, -0.3, 1, 0.9, 0.6, C.g1);
  const sweep = new Vox();
  for (let i = 0; i < 9; i++) sweep.box(i * 0.5, 0, -0.15, 0.5, 0.25, 0.3, C.w);
  const parts: Part[] = [{ v },
    { v: fin, tick: (g, t) => { const a = t * 0.7; g.position.set(-8 + Math.cos(a) * 3.8, -0.2 + Math.sin(t * 2) * 0.25, 5 + Math.sin(a) * 3); g.rotation.y = -a - Math.PI / 2; } },
    { v: sweep, at: [4, 0.6, 6], tick: (g, t) => { g.rotation.y = -t * 1.6; } }];
  // packets: green passes through, red bounces
  [C.g, C.r].forEach((c, i) => parts.push({ v: new Vox().box(-0.6, 0, -0.6, 1.2, 1.2, 1.2, c), tick: (g, t) => {
    const k = (t * 0.35 + i * 0.5) % 1;
    const x = i ? 19 - 5 * Math.sin(k * Math.PI) : 20 - k * 14;
    g.position.set(x, i ? 1 + Math.sin(k * Math.PI) * 0.4 : 1, -1 + i * 3);
    g.scale.setScalar(Math.max(0.01, Math.min(1, k * 8, (1 - k) * 8)));
  } }));
  return parts;
};

const cloud = (): Part[] => {
  const v = new Vox();
  // container whale
  v.box(-13, 0, -5, 12, 4.4, 7, C.b).box(-1, 0.6, -4.6, 3, 4.6, 6.2, C.b).box(2, 1.2, -4, 1.2, 3, 5, C.b).box(-13, 0, 2, 13, 1.2, 0.15, C.w).box(0.2, 3.2, 1.6, 0.8, 0.8, 0.15, C.w).box(0.45, 3.4, 1.75, 0.4, 0.4, 0.1, C.k);
  v.box(-15.4, 2, -2.8, 2.4, 2, 2.6, C.b).box(-17, 3.6, -5, 2, 1.2, 7, C.b);
  const cols = [C.r, C.y, C.g, C.w, C.g2, C.r, C.g, C.y, C.w];
  const crate = (x: number, y: number, z: number, c: string) => { v.box(x, y, z, 3.4, 2.2, 2.8, c); for (let k = 0; k < 4; k++) v.box(x + 0.35 + k * 0.8, y + 0.3, z + 2.8, 0.3, 1.6, 0.08, C.g5); };
  for (let i = 0; i < 3; i++) { crate(-12.6 + i * 3.7, 4.4, -1.4, cols[i]); crate(-12.6 + i * 3.7, 4.4, -4.6, cols[i + 3]); }
  crate(-10.8, 6.6, -1.4, cols[6]); crate(-7.1, 6.6, -1.4, cols[8]); crate(-9, 8.8, -1.4, cols[5]);
  const r = rng(8);
  for (let i = 0; i < 60; i++) v.box(-17 + r() * 22, 0, -8 + r() * 13, 1 + r() * 1.6, 0.16, 0.35, C.b, FX.chase, r());
  // EC2 cloud
  v.box(4, 8, -13, 14, 2.4, 7, C.w).box(6, 10.4, -12.4, 9, 2, 5.6, C.w).box(8, 12.4, -11.8, 4.6, 1.4, 4.2, C.w).box(2.8, 8.4, -11.6, 1.2, 1.4, 4, C.w).box(18, 8.4, -11.6, 1.2, 1.4, 4, C.w);
  for (let i = 0; i < 3; i++) { const x = 5.2 + i * 4.2; v.box(x + 1.3, 5.6, -9.7, 0.3, 2.4, 0.3, C.g2).box(x, 2.8, -11, 3, 2.8, 3, C.y).box(x + 0.4, 4.4, -8, 1.4, 0.5, 0.1, C.k).box(x + 2.2, 4.4, -8, 0.4, 0.4, 0.1, C.g, FX.led, i * 0.3); }
  // penguin
  v.box(11, 0.6, 3, 4, 5, 3.6, C.g4).box(11.5, 1, 6.6, 3, 4, 0.3, C.w).box(11.4, 5.6, 3.2, 3.2, 2.8, 3.2, C.g4).box(11.7, 6.6, 6.4, 1, 1.2, 0.2, C.w).box(13.3, 6.6, 6.4, 1, 1.2, 0.2, C.w).box(12.1, 6.9, 6.6, 0.4, 0.5, 0.08, C.k).box(13.4, 6.9, 6.6, 0.4, 0.5, 0.08, C.k);
  v.box(12.3, 5.8, 6.4, 1.4, 0.7, 1, C.y).box(11, 0, 5, 1.7, 0.6, 2.8, C.y).box(13.3, 0, 5, 1.7, 0.6, 2.8, C.y).box(10.4, 2, 3.8, 0.6, 3, 1.8, C.g4).box(15, 2, 3.8, 0.6, 3, 1.8, C.g4);
  // CI belt
  v.box(-12, 1, 8.4, 20, 0.5, 2.8, C.g3);
  for (let i = 0; i < 6; i++) v.box(-11.6 + i * 3.6, 0, 9.4, 0.5, 1, 0.8, C.g2);
  v.box(-3.4, 1.5, 7.8, 0.8, 4.6, 0.6, C.g1).box(-3.4, 1.5, 11.2, 0.8, 4.6, 0.6, C.g1).box(-3.4, 6.1, 7.8, 0.8, 0.8, 4, C.g1).box(-3.2, 5.4, 8.6, 0.4, 0.5, 2.4, C.g, FX.led, 0);
  const parts: Part[] = [{ v }];
  for (let i = 0; i < 4; i++) for (const done of [false, true]) {
    const c = new Vox().box(-0.9, 0, -0.9, 1.8, 1.8, 1.8, done ? C.g : C.g1);
    if (done) c.sprite(["    #", "#  # ", " ##  "], { "#": C.w }, -0.75, 0.5, 0.9, 0.1, { s: 0.3 });
    parts.push({ v: c, at: [0, 1.5, 9.8], tick: (g, t) => { const x = -12 + ((t * 2 + i * 5) % 20); g.position.x = x; g.visible = done === x > -3; } });
  }
  return parts;
};

const code = (): Part[] => {
  const v = new Vox();
  // elephant
  for (const x of [-13, -7.4]) for (const z of [-9, -5.2]) v.box(x, 0, z, 2, 3.6, 2, C.b).box(x, 0, z + 2, 2, 0.6, 0.1, C.w);
  v.box(-13.6, 3.6, -9.4, 9, 6, 6.8, C.b).box(-4.6, 5, -8.8, 4, 5.4, 5.6, C.b).box(-4.4, 5.4, -3.2, 2.6, 4, 0.7, "#5a9bf0").box(-0.6, 5.6, -7, 1.3, 2.4, 2, C.b).box(0.7, 1.4, -7, 1.2, 6, 2, C.b).box(1.9, 1.4, -7, 1.2, 1.1, 2, C.b);
  v.box(-0.6, 5, -4.8, 2.4, 0.6, 0.6, C.w).box(-0.6, 5, -7.9, 2.4, 0.6, 0.6, C.w).box(-1.6, 8.4, -3.2, 0.7, 0.7, 0.12, C.k).box(-14.2, 5, -6.3, 0.6, 3.4, 0.6, C.b);
  // two-tone snake
  const path: [number, number][] = [];
  for (let i = 0; i <= 40; i++) path.push([-14 + i * 0.38, 7 + Math.sin(i * 0.42) * 2.4]);
  path.forEach(([x, z], i) => v.box(x, 0, z, 1.6, 1.6, 1.7, Math.floor(i / 5) % 2 ? C.y : C.b));
  v.box(1.2, 0.4, 3.8, 3, 2.2, 2.8, C.b).box(4.2, 0.8, 4.4, 0.8, 1.2, 1.6, C.b).box(2.8, 1.7, 6.6, 0.6, 0.6, 0.1, C.w).box(5, 0.9, 5, 1.4, 0.2, 0.3, C.r);
  // coffee
  v.disc(10, 0, 7, 5, 0.5, C.g1, 0.5).disc(10, 0.5, 7, 3, 4.6, C.w, 0.5).disc(10, 5.1, 7, 2.5, 0.1, "#6b3a1e", 0.5);
  v.box(13, 1.6, 6.6, 1.8, 0.7, 0.8, C.w).box(13, 3.8, 6.6, 1.8, 0.7, 0.8, C.w).box(14.4, 1.6, 6.6, 0.7, 2.9, 0.8, C.w);
  // TS and SQL blocks
  v.box(-1.4, 0, 10.4, 4, 4, 3, C.b).sprite(["### ##", " #  # ", " #   #", " #  ##"], { "#": C.w }, -0.8, 0.9, 13.4, 0.12, { s: 0.45 });
  const parts: Part[] = [{ v }];
  const core = new Vox().box(-1.2, -1.2, -1.2, 2.4, 2.4, 2.4, C.b);
  parts.push({ v: core, at: [9, 7.5, -8], tick: (g, t) => { g.rotation.y = t; } });
  for (let k = 0; k < 3; k++) {
    const ring = new Vox();
    for (let a = 0; a < 44; a++) { const th = (a / 44) * 6.283; ring.box(Math.cos(th) * 6.4 - 0.25, Math.sin(th) * 2.5 - 0.25, -0.25, 0.5, 0.5, 0.5, C.b, FX.chase, a / 44); }
    parts.push({ v: ring, at: [9, 7.5, -8], tick: (g, t) => { g.rotation.set(0, 0.35 + Math.sin(t * 0.4) * 0.35, (k * Math.PI) / 3); } });
  }
  for (let i = 0; i < 3; i++) parts.push({ v: new Vox().box(-0.4, 0, -0.4, 0.8, 1.4, 0.8, C.g1), tick: (g, t) => { const k = (t * 0.3 + i / 3) % 1; g.position.set(9 + i + Math.sin(k * 7) * 0.5, 5.4 + k * 5, 7); g.scale.setScalar(Math.max(0.01, 1 - k)); } });
  return parts;
};

const hardware = (): Part[] => {
  const v = new Vox();
  // Raspberry Pi
  v.box(-14, 0.4, 2, 15, 0.6, 10, C.g).box(-8.6, 1, 5.4, 3.2, 0.7, 3.2, C.g4).box(-3.6, 1, 5.6, 2.4, 0.5, 2.8, C.k);
  for (let i = 0; i < 20; i++) v.box(-13 + i * 0.52, 1, 2.4, 0.3, 1, 0.3, C.y).box(-13 + i * 0.52, 1, 2.95, 0.3, 1, 0.3, C.y);
  v.box(-1.4, 1, 2.6, 3, 2, 2.4, C.g1).box(-1.4, 1, 5.6, 3, 2, 2.4, C.g1).box(-1.4, 1, 8.8, 3, 1.8, 2.4, C.g2).box(1.6, 1.4, 3, 0.05, 1.2, 1.6, C.b).box(1.6, 1.4, 6, 0.05, 1.2, 1.6, C.b);
  v.box(-12.4, 1, 10.8, 1.6, 0.7, 1.4, C.g1).box(-9, 1, 10.8, 1.8, 0.7, 1.4, C.g1).box(-13.4, 1, 4.6, 0.4, 0.3, 0.4, C.r).box(-13.4, 1, 5.4, 0.4, 0.3, 0.4, C.w, FX.led, 0.2);
  // printer frame
  v.box(-13, 0, -13, 11, 1.2, 10, C.g4).box(-12.2, 1.2, -12, 9.4, 0.4, 8, C.g2);
  for (const x of [-13, -2.8]) v.box(x, 1.2, -9, 0.8, 12, 0.8, C.g1);
  v.box(-13, 13.2, -9, 11, 0.8, 0.8, C.g1).box(-4.6, 0.3, -3, 1.6, 0.6, 0.1, C.b, FX.led, 0);
  v.disc(-7.5, 14, -8.6, 2, 1.4, C.r, 0.5);
  // laptops taking an update
  for (let r = 0; r < 3; r++) for (let i = 0; i < 2; i++) laptop(v, 3.4 + i * 5.6, -12 + r * 4.6, [C.g, C.b, C.g, C.g, C.y, C.g][r * 2 + i], r * 0.3 + i * 0.13);
  // Arduino
  v.box(6, 0.4, 5, 8.5, 0.5, 6, C.b).box(5.4, 0.9, 5.6, 2, 1.4, 1.8, C.g1).box(5.6, 0.9, 9, 1.6, 1.2, 1.4, C.k).box(9, 0.9, 8.4, 4.4, 0.5, 1.2, C.k).box(7.4, 0.9, 5.2, 6.4, 0.9, 0.5, C.g5).box(8.6, 0.9, 10.3, 5.2, 0.9, 0.5, C.g5).box(12.6, 0.9, 7, 0.4, 0.3, 0.4, C.y, FX.led, 0.5);
  const parts: Part[] = [{ v }];
  // print layers appear one at a time
  const layers = 14;
  const at = (t: number) => (t * 0.9) % (layers + 5);
  for (let i = 0; i < layers; i++) {
    const w = i < 6 ? 5 - i * 0.3 : i < 9 ? 3.2 : 3.2 + (i - 8) * 0.3;
    parts.push({ v: new Vox().box(-w / 2, 0, -w / 2, w, 0.5, w, i % 5 === 4 ? C.y : C.r), at: [-7.5, 1.6 + i * 0.5, -8.4], tick: (g, t) => { g.visible = at(t) > i; } });
  }
  const gantry = new Vox().box(-5.2, 0, 0.6, 10.4, 0.7, 0.7, C.g1);
  const head = new Vox().box(-0.9, 0.2, -0.6, 1.8, 2, 1.4, C.g2).box(-0.2, -0.4, -0.2, 0.4, 0.6, 0.4, C.y);
  const yy = (t: number) => 2.2 + Math.min(layers, Math.floor(at(t))) * 0.5;
  parts.push({ v: gantry, at: [-7.5, 3, -9], tick: (g, t) => { g.position.y = yy(t) + 0.6; } });
  parts.push({ v: head, at: [-7.5, 3, -8.4], tick: (g, t) => { g.position.set(-7.5 + Math.sin(t * 5) * 2, yy(t), -8.4 + Math.sin(t * 1.7) * 1.2); } });
  return parts;
};

const contact = (): Part[] => {
  const v = new Vox();
  for (let y = 0; y < 8; y += 2) { const h = 3 - y * 0.2; for (const sx of [-1, 1]) for (const sz of [-1, 1]) v.box(-3 + sx * h, y, -5 + sz * h, 0.6, 2, 0.6, C.g2); v.box(-3 - h, y + 1.7, -5 + h, h * 2 + 0.6, 0.4, 0.6, C.g3).box(-3 + h, y + 1.7, -5 - h, 0.6, 0.4, h * 2 + 0.6, C.g3); }
  v.box(-5.4, 8, -7.4, 5.4, 0.8, 5.4, C.g1);
  rack(v, -13, -8, 7, 123); rack(v, 5, -10, 9, 124);
  palm(v, 12, -3, 11); palm(v, -12, 4, 9);
  // mailbox
  v.box(5.4, 0, 5, 0.8, 3.4, 0.8, C.g2).box(3.6, 3.4, 3.4, 4.4, 2.6, 3.4, C.b).box(4.1, 6, 3.4, 3.4, 0.7, 3.4, C.b).box(8, 4.6, 5.2, 0.3, 2.6, 0.5, C.r).box(8, 6.2, 5.7, 0.3, 1, 1.2, C.r).box(4.6, 4.4, 6.8, 2.4, 1.2, 0.1, C.w);
  const parts: Part[] = [{ v }];
  const dish = new Vox();
  // bowl opens along +y, then is tilted to the sky
  [1.2, 2.2, 3.2, 4.2, 5.2, 6.2, 7.2].forEach((r, i) => { for (let a = 0; a < r * 8; a++) { const th = (a / (r * 8)) * 6.283; dish.box(Math.cos(th) * r - 0.6, i * i * 0.1, Math.sin(th) * r - 0.6, 1.2, 0.8, 1.2, ["#6a6a6a", "#747474", "#828282", "#929292", "#a4a4a4", "#b8b8b8", C.w][i]); } });
  dish.box(-1.2, -0.3, -1.2, 2.4, 0.7, 2.4, C.g1).box(-0.25, 0, -0.25, 0.5, 6.4, 0.5, C.g3).box(-0.8, 6.4, -0.8, 1.6, 1.6, 1.6, C.r);
  parts.push({ v: dish, at: [-2.7, 10.4, -4.7], tick: (g, t) => { g.rotation.set(0.5, Math.sin(t * 0.35) * 0.5 + 1.5, 0, "YXZ"); } });
  for (let i = 0; i < 5; i++) parts.push({ v: new Vox().box(-0.6, -0.6, -0.6, 1.2, 1.2, 1.2, LEDS[i % 4]), tick: (g, t) => { const k = (t * 0.25 + i / 5) % 1; g.position.set(-1 + k * 7, 14 + k * 12, -2 + k * 10); g.scale.setScalar(Math.max(0.01, Math.min(1, k * 6, (1 - k) * 4))); } });
  const wave = new Vox(); person(wave, -1, 0, C.r, C.b, C.g);
  parts.push({ v: wave, at: [0, 0, 8], tick: (g, t) => { g.position.y = Math.abs(Math.sin(t * 3)) * 0.7; } });
  return parts;
};

export const stations: Partial<Record<StopId, () => Part[]>> = {
  about, education, roofed, caley, county, init, fiu, soc, relay, rag, alpaca, campus, data, security, cloud, code, hardware, contact,
};

/** One car of the packet train, pointing along +x. */
export function car(i: number, gold = false) {
  const v = new Vox();
  v.box(-3, 0.9, -1.6, 6, 0.5, 3.2, C.g4);
  for (const x of [-2.4, 1.4]) for (const z of [-1.8, 1.4]) v.box(x, 0.2, z, 1, 1, 0.4, C.g2);
  if (i === 0) {
    v.box(-3, 1.4, -1.5, 2.6, 3.6, 3, C.b).box(-3.3, 5, -1.8, 3.2, 0.5, 3.6, C.b).box(-0.4, 1.4, -1.2, 3.2, 2, 2.4, C.b).box(1.6, 3.4, -0.4, 0.8, 1.4, 0.8, C.g1).box(2.8, 1.8, -0.4, 0.2, 0.8, 0.8, C.y).box(-2.5, 3.2, 1.5, 1.6, 1.2, 0.1, C.k);
  } else {
    // a rack server riding flat
    v.box(-2.8, 1.4, -1.5, 5.6, 2.8, 3, C.g3).box(-2.8, 4.2, -1.5, 5.6, 0.4, 3, LEDS[i % 4]);
    for (let k = 0; k < 3; k++) v.box(-2.4 + k * 1.8, 1.8, 1.5, 1.4, 1.9, 0.1, C.g5).box(-1.6 + k * 1.8, 3.1, 1.6, 0.35, 0.35, 0.1, LEDS[(i + k) % 4], FX.led, k * 0.3);
  }
  v.box(-3.5, 1, -0.2, 0.5, 0.3, 0.4, C.g1);
  if (gold) v.boxes.forEach((b) => { b[6] = ([...LEDS, C.w, C.g1] as string[]).includes(b[6]) ? "#ffcb3d" : "#b97f0a"; });
  return v;
}

/** Hidden collectable, centred on its own origin. */
export const cube = () => new Vox().box(-0.7, -0.7, -0.7, 1.4, 1.4, 1.4, C.y).box(-0.4, -0.4, -0.8, 0.8, 0.8, 1.6, C.w).box(-0.8, -0.4, -0.4, 1.6, 0.8, 0.8, C.w).box(-0.4, -0.8, -0.4, 0.8, 1.6, 0.8, C.w);
