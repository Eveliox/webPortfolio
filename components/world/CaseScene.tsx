"use client";

import dynamic from "next/dynamic";
import type { StopId } from "@/lib/stops";

const StationView = dynamic(() => import("./StationView"), { ssr: false });

export function CaseScene({ id }: { id: StopId }) {
  return <div className="case-scene"><StationView id={id} /></div>;
}
