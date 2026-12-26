"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import { personal } from "@/lib/data";
import { loadFound, play, usePlay } from "@/lib/play";
import { setSound } from "@/lib/sound";
import { stops } from "@/lib/stops";
import { cubeCount } from "./hotspots";

const World = dynamic(() => import("./World"), { ssr: false });

// The line: every stop after the gate, grouped by section.
const line = stops.slice(1);
const groups = [
  ["start", ""],
  ["about", "About"],
  ["experience", "Experience"],
  ["projects", "Projects"],
  ["tools", "Tools"],
  ["contact", "Contact"],
].map(([id, label]) => ({ id, label, stops: line.filter((s) => s.group === id) }));

const drive = (by: number) => dispatchEvent(new CustomEvent("tour:drive", { detail: by }));

export function Hud() {
  const [index, setIndex] = useState(0);
  const [plan, setPlan] = useState(false);
  const { sound, found } = usePlay();
  const active = stops[index].group;
  const all = found.length >= cubeCount;

  useEffect(() => {
    loadFound();
    const on = (e: Event) => setIndex((e as CustomEvent).detail);
    addEventListener("tour:stop", on);
    return () => {
      removeEventListener("tour:stop", on);
      setSound(false);
      play.set({ sound: false });
    };
  }, []);

  const view = (next: boolean) => {
    setPlan(next);
    dispatchEvent(new CustomEvent("tour:view", { detail: next ? "plan" : "iso" }));
  };

  return (
    <>
      <World />
      <header className="hud">
        <div className="hud-top">
          <a href="#gate" className="hud-name">{personal.name}</a>
          <button type="button" aria-pressed={plan} title="View from above" onClick={() => view(!plan)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={plan ? "M5 5h14v14H5z" : "M9 6h12l-6 12H3z"} /></svg>
            <span className="sr-only">View from above</span>
          </button>
          <button type="button" aria-pressed={sound} title="Sound" onClick={() => { setSound(!sound); play.set({ sound: !sound }); }}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h5l6-5v16l-6-5H3z" /><path d={sound ? "M18 8v8M21 5v14" : "M17 9l5 6M22 9l-5 6"} /></svg>
            <span className="sr-only">Sound</span>
          </button>
          <Link href="/quick">Quick view</Link>
          <a href={personal.resume} target="_blank" rel="noopener noreferrer">
            Résumé<span className="sr-only"> (opens in new tab)</span>
          </a>
        </div>

        <div className={index === 0 ? "dock is-parked" : "dock"}>
          <button type="button" className="dock-key" aria-label="Previous stop" onClick={() => drive(-1)}>←</button>
          <nav className="line" aria-label="Tour stops">
            <span className="line-track" aria-hidden="true" />
            {groups.map((g) => (
              <div key={g.id} className="line-group" style={{ "--n": g.stops.length } as CSSProperties} data-active={active === g.id || undefined}>
                <div className="line-stops">
                  {g.stops.map((s) => (
                    <a key={s.id} href={`#${s.id}`} title={s.title} aria-label={s.title} aria-current={stops[index].id === s.id ? "location" : undefined} data-found={found.includes(`cube-${s.id}`) || undefined} />
                  ))}
                </div>
                {g.label && <a className="line-label" href={`#${g.stops[0].id}`}>{g.label}</a>}
              </div>
            ))}
            <svg className="line-engine" viewBox="0 0 13 9" shapeRendering="crispEdges" aria-hidden="true" style={{ left: `${((Math.max(1, index) - 0.5) / line.length) * 100}%` }}>
              <path fill={all ? "#ffcb3d" : "#2f80ed"} d="M0 0h6v3h6v4H0z" /><path fill="#dcdcdc" d="M9 1h2v2H9zM1 7h3v2H1zM8 7h3v2H8z" /><path fill="#000" d="M2 2h2v2H2z" />
            </svg>
          </nav>
          <button type="button" className="dock-key" aria-label="Next stop" disabled={index === stops.length - 1} onClick={() => drive(1)}>→</button>
          <p className="dock-cubes" data-all={all || undefined} title="Hidden cubes found">
            <i aria-hidden="true" /><span aria-hidden="true">{found.length}/{cubeCount}</span>
            <span className="sr-only" role="status">{all ? "All cubes found. Enjoy the gold train." : `${found.length} of ${cubeCount} hidden cubes`}</span>
          </p>
        </div>
      </header>
    </>
  );
}
