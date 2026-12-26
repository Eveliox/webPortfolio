"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { StopId } from "@/lib/stops";
import { createStation } from "./scene";

/** A single scene from the tour, turning slowly. Drag to look around. */
export default function StationView({ id }: { id: StopId }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch {
      canvas.parentElement!.hidden = true;
      return;
    }
    const managed = THREE.ColorManagement.enabled;
    THREE.ColorManagement.enabled = false;
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    renderer.setClearColor(0, 0);
    const world = createStation(id);
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 300);
    const still = matchMedia("(prefers-reduced-motion: reduce)");

    const size = () => {
      const { clientWidth: w, clientHeight: h } = canvas;
      renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 1000 ? 3 : 2));
      renderer.setSize(w, h, false);
      const half = Math.max(19, (24 * h) / w), wide = (half * w) / h;
      camera.left = -wide; camera.right = wide; camera.top = half; camera.bottom = -half;
      camera.updateProjectionMatrix();
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(canvas);

    let turn = 0, drag: number | null = null, visible = true;
    const down = (e: PointerEvent) => { drag = e.clientX; canvas.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => { if (drag !== null) { turn -= (e.clientX - drag) * 0.006; drag = e.clientX; } };
    const end = () => { drag = null; };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(canvas);

    let t = 4, prev = performance.now(), raf = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      if (!visible) return;
      if (!still.matches) t += dt;
      const az = 0.6 + turn + (still.matches ? 0 : Math.sin(t * 0.25) * 0.25), el = 0.62;
      camera.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(120);
      camera.position.y += 7;
      camera.lookAt(0, 7, 0);
      world.update(t);
      renderer.render(world.scene, camera);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", end);
      canvas.removeEventListener("pointercancel", end);
      world.dispose();
      renderer.dispose();
      THREE.ColorManagement.enabled = managed;
    };
  }, [id]);

  return <canvas ref={ref} aria-hidden="true" />;
}
