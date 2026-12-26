"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { KM_RANGE, OVERLAP_KM, collect, play } from "@/lib/play";
import { ambience, sfx } from "@/lib/sound";
import { landmarks, stops } from "@/lib/stops";
import { spots, zToKm, lineZ } from "./hotspots";
import { labels } from "./labels";
import { TEXT_SLOTS, createScene } from "./scene";

const TEXT_PX = 24; // CSS pixels per world unit before the floor transform
const DEG = Math.PI / 180;
const ease = (t: number) => t * t * (3 - 2 * t);
const snap = (n: number) => Math.floor(n / 0.7) * 0.7;
const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));

export default function World() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const floor = useRef<HTMLDivElement>(null);
  const hot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas.current!, alpha: true, antialias: true, powerPreference: "high-performance" });
    } catch {
      document.documentElement.classList.add("no-world");
      return; // the page still reads as a normal document
    }
    // Colours are authored as final screen values, so skip colour conversion.
    const managed = THREE.ColorManagement.enabled;
    THREE.ColorManagement.enabled = false;
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    renderer.setClearColor(0, 0);

    const world = createScene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 800);
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const nodes = Array.from(floor.current!.children) as HTMLElement[];

    const pins = Array.from(hot.current!.children) as HTMLElement[];

    // Phone screens pack 3 pixels per point and are held close, so they need more detail.
    const phone = document.documentElement.clientWidth < 1000;
    const least = Math.min(devicePixelRatio, phone ? 1.5 : 0.5);
    let w = 0, h = 0, sharp = Math.min(devicePixelRatio, phone ? 3 : 2);
    let gaps: number[] = [], before: { sharp: number; gap: number } | null = null, settled = false;
    let starts: number[] = [], ends: number[] = [], widths: number[] = [];
    const measure = () => {
      w = document.documentElement.clientWidth;
      h = window.innerHeight;
      renderer.setPixelRatio(Math.min(devicePixelRatio, sharp));
      renderer.setSize(w, h, false);
      widths = nodes.map((n) => n.offsetWidth / TEXT_PX);
      const els = stops.map((s) => document.getElementById(s.id)!);
      starts = els.map((el) => el.getBoundingClientRect().top + scrollY);
      ends = els.map((el, i) => Math.max(starts[i], starts[i] + el.offsetHeight - h));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    addEventListener("resize", measure);

    const mouse = { x: 0, y: 0 };
    let plan = 0, planGoal = 0;
    let focus: { x: number; z: number; from: number; arrived: boolean } | null = null;
    let active = -1;
    let basis = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }; // floor → screen
    let burstAt = -99;

    const onMove = (e: PointerEvent) => { mouse.x = e.clientX / w - 0.5; mouse.y = e.clientY / h - 0.5; };
    const onDown = (e: PointerEvent) => {
      if (still.matches || (e.target as Element).closest("a, button, .panel, .hud")) return;
      const { a, b, c, d, e: ex, f } = basis;
      const det = a * d - b * c, sx = e.clientX - ex, sy = e.clientY - f;
      world.uniforms.uBurst.value.set((sx * d - sy * c) / det, (sy * a - sx * b) / det, 0);
      burstAt = clock;
      sfx.thump();
    };
    // Drive with the arrow keys or the menu buttons. Quick presses add up.
    let heading = 0, pressed = 0;
    const drive = (by: number) => {
      const now = performance.now();
      const base = now - pressed < 1200 ? heading : Math.round(at);
      pressed = now;
      heading = clamp(base + by, 0, stops.length - 1);
      scrollTo({ top: starts[heading] });
    };
    const onDrive = (e: Event) => drive((e as CustomEvent).detail);
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || (e.key !== "ArrowRight" && e.key !== "ArrowLeft")) return;
      if ((e.target as Element).closest?.("input, textarea, select, pre")) return;
      e.preventDefault();
      drive(e.key === "ArrowRight" ? 1 : -1);
    };
    addEventListener("tour:drive", onDrive);
    addEventListener("keydown", onKey);

    // Drag Relay's yellow line: turn pointer movement back into floor distance.
    const grip = pins[spots.findIndex((s) => s.kind === "relay")];
    let from: { x: number; y: number; z: number } | null = null;
    const gripDown = (e: PointerEvent) => { from = { x: e.clientX, y: e.clientY, z: lineZ(play.get().km) }; grip.setPointerCapture(e.pointerId); e.preventDefault(); };
    const gripMove = (e: PointerEvent) => {
      if (!from) return;
      // Movement measured along the direction the line slides on screen.
      const { c, d } = basis;
      const z = from.z + ((e.clientX - from.x) * c + (e.clientY - from.y) * d) / (c * c + d * d);
      const km = clamp(zToKm(z), KM_RANGE[0], KM_RANGE[1]);
      if (km <= OVERLAP_KM && play.get().km > OVERLAP_KM) sfx.step(2);
      play.set({ km });
    };
    const gripUp = () => { from = null; };
    grip.addEventListener("pointerdown", gripDown);
    grip.addEventListener("pointermove", gripMove);
    grip.addEventListener("pointerup", gripUp);
    grip.addEventListener("pointercancel", gripUp);
    const onView = (e: Event) => { planGoal = (e as CustomEvent).detail === "plan" ? 1 : 0; };
    const onFocus = (e: Event) => {
      const l = landmarks[(e as CustomEvent).detail];
      const s = l && stops.find((s) => s.id === l.stop);
      if (!s) { focus = null; return; }
      // On phones the panel covers the world, so go back up to the clear part first.
      const from = w < 1000 ? starts[stops.indexOf(s)] : scrollY;
      focus = { x: s.x + l.x, z: s.z + l.z, from, arrived: false };
      if (from !== scrollY) scrollTo({ top: from });
    };
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("click", onDown as EventListener);
    addEventListener("tour:view", onView);
    addEventListener("tour:focus", onFocus);

    /** Route position for the current scroll: whole numbers are stops. */
    const locate = () => {
      const y = scrollY;
      let i = 0;
      while (i < stops.length - 1 && y >= starts[i + 1]) i++;
      if (i === stops.length - 1 || y <= ends[i]) return i;
      const f = (y - ends[i]) / (starts[i + 1] - ends[i]);
      return still.matches ? i + (f > 0.5 ? 1 : 0) : i + ease(clamp(f));
    };

    let clock = 0, prev = performance.now(), raf = 0;
    let at = locate();
    const cur = { x: stops[0].x, z: stops[0].z, ppu: 0, cx: 0, cy: 0 };
    const back = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), m = new THREE.Matrix4();

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const gap = now - prev;
      const dt = Math.min(0.05, gap / 1000);
      // Struggling devices get a softer picture instead of a slower one. If softer
      // isn't faster (Low Power Mode holds iPhones at 30fps), go back to sharp for good.
      if (!settled && gap < 400 && gaps.push(gap) >= 60) {
        const typical = gaps.sort((p, q) => p - q)[30];
        gaps = [];
        if (before && typical > before.gap * 0.88) {
          sharp = before.sharp;
          settled = true;
          measure();
        } else if (typical > 26 && sharp > least) {
          before = { sharp, gap: typical };
          sharp = Math.max(least, sharp * 0.75);
          measure();
        } else before = null;
      }
      prev = now;
      const calm = still.matches;
      clock = calm ? 4 : clock + dt;
      const follow = calm ? 1 : 1 - Math.exp(-dt * 7);
      at += (locate() - at) * follow;
      plan += (planGoal - plan) * (calm ? 1 : 1 - Math.exp(-dt * 5));
      if (focus) {
        const away = Math.abs(scrollY - focus.from);
        if (away < 4) focus.arrived = true;
        else if (away > 60 && focus.arrived) { focus = null; dispatchEvent(new Event("tour:release")); }
      }

      const i = Math.min(stops.length - 2, Math.floor(at)), f = clamp(at - i);
      const A = stops[i], B = stops[i + 1];
      const mix = (a: number, b: number) => a + (b - a) * f;

      // Clear area: left of the panel on desktop, above the panel on phones.
      const wide = w >= 1000;
      const view = (s: (typeof stops)[number]) => {
        if (s.id === "gate") return { cx: w / 2, cy: h * (wide ? 0.36 : 0.32), ppu: Math.min(w * 0.94, h * 1.05) / s.span };
        const x0 = wide ? 20 : 0, x1 = wide ? w - 470 : w;
        return { cx: (x0 + x1) / 2, cy: h * (wide ? 0.5 : 0.36), ppu: ((wide ? Math.min(x1 - x0, h * 0.84) : Math.min(w, h * 1.15) * 0.92)) / s.span };
      };
      const va = view(A), vb = view(B);
      const pull = calm || i === 0 ? 1 : 1 - 0.2 * Math.sin(f * Math.PI);
      const goal = {
        x: focus ? focus.x : mix(A.x, B.x), z: focus ? focus.z : mix(A.z, B.z),
        ppu: mix(va.ppu, vb.ppu) * pull * (focus ? 1.5 : 1), cx: mix(va.cx, vb.cx), cy: mix(va.cy, vb.cy),
      };
      const k = calm || !cur.ppu ? 1 : 1 - Math.exp(-dt * 9);
      (Object.keys(goal) as (keyof typeof goal)[]).forEach((key) => { cur[key] += (goal[key] - cur[key]) * k; });

      const tilt = Math.max(plan, mix(A.plan ? 1 : 0, B.plan ? 1 : 0));
      const sway = calm ? 0 : 1 - tilt;
      const az = (35 * (1 - tilt) + mouse.x * 5 * sway) * DEG;
      const el = (41 + 49 * tilt - mouse.y * 4 * sway) * DEG;
      back.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
      right.set(Math.cos(az), 0, -Math.sin(az));
      up.crossVectors(back, right);
      camera.quaternion.setFromRotationMatrix(m.makeBasis(right, up, back));
      camera.position.set(cur.x, 0, cur.z).addScaledVector(back, 400);
      const { ppu, cx, cy } = cur;
      camera.left = -cx / ppu; camera.right = (w - cx) / ppu;
      camera.top = cy / ppu; camera.bottom = -(h - cy) / ppu;
      camera.updateProjectionMatrix();

      const a = ppu * right.x, b = -ppu * up.x, c = ppu * right.z, d = -ppu * up.z;
      basis = { a, b, c, d, e: cx - a * cur.x - c * cur.z, f: cy - b * cur.x - d * cur.z };
      const det = a * d - b * c, ox = w / 2 - cx, oy = h / 2 - cy;
      const fx = cur.x + (ox * d - oy * c) / det, fz = cur.z + (oy * a - ox * b) / det;

      const corner = Math.hypot((w / 2 * d) / det, (h / 2 * a) / det);
      world.uniforms.uRadius.value = calm ? 120 : clamp(corner * 1.15, 50, 84);
      world.uniforms.uBurst.value.z = clamp(clock - burstAt, 0, 99);
      const y = scrollY;
      const progress = (s: number) => {
        const next = starts[s + 1] ?? starts[s] + h * 1.4;
        return calm ? 0.2 : (y - starts[s]) / (next - starts[s]);
      };
      const moved = world.update(clock, at, progress, i === 0 ? ease(f) : 1, fx, fz);
      renderer.render(world.scene, camera);
      const here = (id: string) => clamp(1.4 - Math.abs(at - stops.findIndex((s) => s.id === id)));
      const lift = progress(stops.findIndex((s) => s.id === "init"));
      ambience(Math.max(here("about"), here("soc")), calm ? 0 : clamp((lift - 0.25) * 8) * clamp((0.95 - lift) * 4), calm ? 0 : moved);

      // Real buttons that ride on top of the things you can touch.
      const { found, km } = play.get();
      spots.forEach((s, n) => {
        const home = stops.findIndex((p) => p.id === s.stop);
        const style = pins[n].style;
        if (Math.abs(at - home) > 0.35 || found.includes(s.id)) { style.visibility = "hidden"; return; }
        const px = stops[home].x + s.at[0] - cur.x, py = s.at[1], pz = stops[home].z + (s.kind === "relay" ? lineZ(km) : s.at[2]) - cur.z;
        const sx = cx + ppu * (px * right.x + pz * right.z), sy = cy - ppu * (px * up.x + py * up.y + pz * up.z);
        style.visibility = sx > 0 && sx < w && sy > 0 && sy < h ? "visible" : "hidden";
        style.transform = `translate(${sx}px, ${sy}px) translate(-50%, -50%)`;
      });

      // The projection is parallel, so one 2D matrix lays real text exactly on the floor.
      let slot = 0;
      labels.forEach((l, n) => {
        const near = Math.hypot(l.x + 8 - fx, l.z - fz);
        const show = clamp((58 - near) / 14) * (l.x < 30 && l.z < 30 && at < 1 ? clamp(at * 2 - 1) : 1);
        const style = nodes[n].style;
        style.visibility = show > 0 ? "visible" : "hidden";
        if (show <= 0) return;
        style.opacity = String(show);
        // Snap to the 0.7 dot grid so no dot is cut in half.
        if (slot < TEXT_SLOTS && show > 0.3) world.text[slot++].set(snap(l.x - 0.4), snap(l.z - 0.2), snap(l.x + widths[n] + 1), snap(l.z + l.size * 1.1 + 0.5));
        const s = 1 / TEXT_PX;
        style.transform = `matrix(${a * s},${b * s},${c * s},${d * s},${basis.e + a * l.x + c * l.z},${basis.f + b * l.x + d * l.z})`;
      });

      while (slot < TEXT_SLOTS) world.text[slot++].setScalar(1e5);

      const stop = Math.round(at);
      if (stop !== active) {
        active = stop;
        dispatchEvent(new CustomEvent("tour:stop", { detail: stop }));
      }
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      removeEventListener("resize", measure);
      removeEventListener("pointermove", onMove);
      removeEventListener("click", onDown as EventListener);
      removeEventListener("tour:drive", onDrive);
      removeEventListener("keydown", onKey);
      grip.removeEventListener("pointerdown", gripDown);
      grip.removeEventListener("pointermove", gripMove);
      grip.removeEventListener("pointerup", gripUp);
      grip.removeEventListener("pointercancel", gripUp);
      removeEventListener("tour:view", onView);
      removeEventListener("tour:focus", onFocus);
      world.dispose();
      renderer.dispose();
      THREE.ColorManagement.enabled = managed;
    };
  }, []);

  return (
    <>
    <div className="world" aria-hidden="true">
      <div ref={floor} className="floor-text">
        {labels.map((l) => (
          <span key={`${l.x},${l.z}`} className={`floor-${l.kind}`} style={{ fontSize: l.size * TEXT_PX }}>
            {l.text}
          </span>
        ))}
      </div>
      <canvas ref={canvas} />
    </div>
    <div ref={hot} className="hotspots">
      {spots.map((s) =>
        s.kind === "relay" ? (
          // The panel's slider is the keyboard version of this.
          <span key={s.id} className="spot spot-drag" aria-hidden="true">{s.label}</span>
        ) : (
          <button key={s.id} type="button" className={`spot spot-${s.kind}`} aria-label={s.label} title={s.label} onClick={() => { if (s.run) s.run(); else { collect(s.id); sfx.collect(); } }} />
        ),
      )}
    </div>
    </>
  );
}
