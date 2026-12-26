import { play, runTrace } from "@/lib/play";
import { sfx } from "@/lib/sound";
import type { StopId } from "@/lib/stops";

/** Where the draggable Relay line sits, from its distance in km. */
export const lineZ = (km: number) => -0.5 + ((km - 5) / 85) * 10.5;
export const zToKm = (z: number) => 5 + ((z + 0.5) / 10.5) * 85;

export type Spot = { id: string; stop: StopId; at: [number, number, number]; kind: "cube" | "relay" | "act"; label: string; run?: () => void };

/** Hidden cubes, one per stop after the gate. */
const cubes: Partial<Record<StopId, [number, number, number]>> = {
  start: [-15, 1.2, -7], about: [10.6, 5.4, 4], education: [12.5, 1.2, 7], roofed: [2.6, 14.6, -4], caley: [1.4, 16, -7.5],
  county: [11.5, 9.6, 3.5], init: [-6.8, 21.6, -6], fiu: [-9.8, 3.4, 2], soc: [2.4, 1.2, 3], relay: [13, 17.4, -9],
  rag: [5, 16.6, -9], alpaca: [-7, 11.8, 1], campus: [11, 15.4, -9.5], data: [-2.3, 9.2, 5.5], security: [-9, 16.4, -11.5],
  cloud: [10.6, 15.2, -10], code: [-10, 11, -6], hardware: [-7, 2.9, 7], contact: [5.8, 8.2, 5],
};

export const spots: Spot[] = [
  ...(Object.entries(cubes) as [StopId, [number, number, number]][]).map(([stop, at]): Spot => ({ id: `cube-${stop}`, stop, at, kind: "cube", label: "Collect hidden cube" })),
  { id: "relay", stop: "relay", at: [-1, 8, 0], kind: "relay", label: "Drag" },
  { id: "kill", stop: "alpaca", at: [8.3, 3.6, 7.7], kind: "act", label: "Kill switch", run: () => toggleHalt() },
  { id: "search", stop: "soc", at: [-2.5, 8.5, -11], kind: "act", label: "Run search on the wall", run: () => runTrace("order") },
];
export const cubeCount = Object.keys(cubes).length;

export function toggleHalt() {
  const halted = !play.get().halted;
  play.set({ halted });
  if (halted) sfx.stop(); else sfx.go();
}
