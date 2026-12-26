"use client";

import { useEffect, useState } from "react";
import type { Tool } from "@/lib/data";

/** Tools with a model in the world are buttons that send the camera to it. */
export function ToolList({ items }: { items: Tool[] }) {
  const [current, setCurrent] = useState<string | null>(null);

  // Another list may have taken the camera, or the reader scrolled on.
  useEffect(() => {
    const release = () => setCurrent(null);
    const moved = (e: Event) => setCurrent((c) => (c === (e as CustomEvent).detail ? c : null));
    addEventListener("tour:release", release);
    addEventListener("tour:focus", moved);
    return () => {
      removeEventListener("tour:release", release);
      removeEventListener("tour:focus", moved);
    };
  }, []);

  const go = (model: string) => {
    const next = current === model ? null : model;
    setCurrent(next);
    dispatchEvent(new CustomEvent("tour:focus", { detail: next }));
  };

  return (
    <ul className="tools">
      {items.map(({ name, model }) => (
        <li key={name}>
          {model ? (
            <button type="button" aria-pressed={current === model} onClick={() => go(model)}>{name}</button>
          ) : (
            <span>{name}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
