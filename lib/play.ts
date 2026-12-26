import { useSyncExternalStore } from "react";

export type Trace = { kind: "order" | "takeover"; at: number; approved: boolean };

export type Play = {
  /** Distance between Relay's two lines, in km. */
  km: number;
  /** Chosen question in the RAG scene, or null while the papers are shelved. */
  question: number | null;
  halted: boolean;
  trace: Trace | null;
  found: string[];
  sound: boolean;
};

/** Shared by the panels (React) and the 3D scenes (read every frame). */
let state: Play = { km: 70, question: null, halted: false, trace: null, found: [], sound: false };
const listeners = new Set<() => void>();

export const play = {
  get: () => state,
  set(patch: Partial<Play>) {
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => { listeners.delete(l); };
  },
};

const initial = state;
export const usePlay = () => useSyncExternalStore(play.subscribe, play.get, () => initial);

/* ---------- Relay ---------- */
export const OVERLAP_KM = 40;
export const KM_RANGE = [5, 90] as const;

/* ---------- Trace ---------- */
export const STEP_MS = 1000;
/** How many of the three hosts have reported so far. */
export const traceStep = (t: Trace | null, now = performance.now()) =>
  t ? Math.min(3, Math.floor((now - t.at) / STEP_MS)) : 0;
export const runTrace = (kind: Trace["kind"]) => play.set({ trace: { kind, at: performance.now(), approved: false } });

/* ---------- RAG: fictional papers and authored answers ---------- */
export const papers = [
  { title: "Sleep trial, methods", text: "120 adults were randomly assigned to the program or a control group for eight weeks." },
  { title: "Sleep trial, outcomes", text: "The program group reported better sleep scores at eight weeks. No later follow-up." },
  { title: "Coffee and sleep review", text: "Caffeine within six hours of bedtime was linked to shorter sleep in most studies reviewed." },
  { title: "Shift workers survey", text: "Night-shift staff reported the shortest sleep of any group surveyed." },
];
export const questions = [
  { ask: "Did the sleep program work?", sources: [0, 1], answer: ["Yes, over eight weeks. In a randomized trial of 120 adults", 0, ", the program group reported better sleep scores", 1, "."] },
  { ask: "What cuts sleep short?", sources: [2, 3], answer: ["Two things stand out: caffeine within six hours of bed", 0, " and working nights", 1, "."] },
  { ask: "Does it last a year?", sources: [1], answer: ["The papers don’t say. Follow-up stopped at eight weeks", 0, ", so there is no evidence either way."] },
] as const;

/* ---------- Hidden cubes ---------- */
const KEY = "found-cubes";
export function loadFound() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    if (Array.isArray(saved)) play.set({ found: saved.filter((s) => typeof s === "string") });
  } catch { /* private mode or bad data: start fresh */ }
}
export function collect(id: string) {
  if (state.found.includes(id)) return;
  play.set({ found: [...state.found, id] });
  try { localStorage.setItem(KEY, JSON.stringify(state.found)); } catch { /* not saved */ }
}
