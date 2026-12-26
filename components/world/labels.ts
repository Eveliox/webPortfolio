import { landmarks, signs, stops } from "@/lib/stops";

export type Label = { text: string; x: number; z: number; size: number; kind: "title" | "note" | "tag" };

/** Text painted on the floor, in world units. */
export const labels: Label[] = stops.flatMap((s): Label[] => {
  if (!s.title) return [];
  const [dx, dz, size] = s.id === "start" ? [-20, 5.5, 4] : [-14, s.group === "tools" ? 19 : 14, 3.2];
  return [
    { text: s.title, x: s.x + dx, z: s.z + dz, size, kind: "title" },
    ...(s.note ? [{ text: s.note, x: s.x + dx, z: s.z + dz + size * 1.15, size: size * 0.5, kind: "note" as const }] : []),
  ];
});
for (const l of Object.values(landmarks)) {
  const s = stops.find((s) => s.id === l.stop)!;
  const [x, z] = l.text ?? [l.x - 3, l.z + 5.4];
  labels.push({ text: l.label, x: s.x + x, z: s.z + z, size: 1.5, kind: "tag" });
}
for (const l of signs) {
  const s = stops.find((s) => s.id === l.stop)!;
  labels.push({ text: l.label, x: s.x + l.x, z: s.z + l.z, size: 1.5, kind: "tag" });
}

/** True when a point is on or close to floor text. */
export const onLabel = (x: number, z: number, pad: number) =>
  labels.some((l) => x > l.x - pad && x < l.x + l.text.length * l.size * 0.56 + pad && z > l.z - pad && z < l.z + l.size + pad);
