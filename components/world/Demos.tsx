"use client";

import { useEffect, useState } from "react";
import { KM_RANGE, OVERLAP_KM, papers, play, questions, runTrace, traceStep, usePlay, type Trace } from "@/lib/play";
import { sfx } from "@/lib/sound";
import { toggleHalt } from "./hotspots";

export function RelayDemo() {
  const { km } = usePlay();
  const near = km <= OVERLAP_KM;
  return (
    <div className="demo">
      <label htmlFor="km">Distance between the two lines <output>{Math.round(km)} km</output></label>
      <input
        id="km" type="range" min={KM_RANGE[0]} max={KM_RANGE[1]} value={Math.round(km)}
        onChange={(e) => {
          const next = Number(e.target.value);
          if (next <= OVERLAP_KM && !near) sfx.step(2);
          play.set({ km: next });
        }}
      />
      <p role="status" className={near ? "good" : undefined}>
        {near ? "Overlap found. These two utilities should talk." : `Too far apart. Bring them within ${OVERLAP_KM} km.`}
      </p>
    </div>
  );
}

export function RagDemo() {
  const { question } = usePlay();
  const q = question === null ? null : questions[question];
  return (
    <div className="demo">
      <div className="demo-row" role="group" aria-label="Ask a question">
        {questions.map((item, i) => (
          <button key={item.ask} type="button" aria-pressed={question === i} onClick={() => { play.set({ question: question === i ? null : i }); sfx.step(i); }}>
            {item.ask}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {q ? (
          <>
            <p className="answer">{q.answer.map((part, i) => (typeof part === "number" ? <sup key={i}>[{part + 1}]</sup> : part))}</p>
            <ol className="sources">
              {q.sources.map((s) => <li key={s} data-paper={s}><strong>{papers[s].title}.</strong> {papers[s].text}</li>)}
            </ol>
          </>
        ) : (
          <p>Pick a question to pull its papers off the shelf.</p>
        )}
      </div>
      <p className="meta">Made-up papers and pre-written answers.</p>
    </div>
  );
}

export function AlpacaDemo() {
  const { halted } = usePlay();
  const [sent, setSent] = useState(0);
  useEffect(() => {
    if (halted) return;
    const id = setInterval(() => setSent((n) => n + 1), 1150);
    return () => clearInterval(id);
  }, [halted]);
  return (
    <div className="demo">
      <button type="button" className={halted ? "kill is-off" : "kill"} aria-pressed={halted} onClick={toggleHalt}>
        {halted ? "Arm trading again" : "Hit the kill switch"}
      </button>
      <p><strong className="count">{sent}</strong> pretend orders sent</p>
      <p role="status" className={halted ? "bad" : "good"}>{halted ? "Stopped. Nothing leaves until a person arms it." : "Armed. Orders are moving."}</p>
    </div>
  );
}

const runs = {
  order: {
    label: "Trace an order",
    query: "index=store trace_id=3971df0f858e614e\n| transaction trace_id\n| table sourcetype host event duration",
    rows: [["web-01", "checkout request"], ["app-02", "order_placed"], ["pay-01", "payment_authorized"]],
    done: "One order, three hosts, 0.379 seconds.",
  },
  takeover: {
    label: "Trace an account takeover",
    query: "index=lab user=jdoe\n| stats values(event) by src_ip country\n| sort _time",
    rows: [["web-01", "failed logins from abroad"], ["app-02", "login succeeds"], ["pay-01", "admin rights granted"]],
    done: "15 alerts become 2 incidents. The response waits for a person.",
  },
} as const;

/** Re-renders as each host reports. */
function useStep(trace: Trace | null) {
  const [, tick] = useState(0);
  const step = traceStep(trace, typeof performance === "undefined" ? 0 : performance.now());
  useEffect(() => {
    if (!trace) return;
    let last = traceStep(trace);
    const id = setInterval(() => {
      const now = traceStep(trace);
      if (now !== last) { last = now; sfx.step(now); tick((n) => n + 1); }
      if (now >= 3) clearInterval(id);
    }, 60);
    return () => clearInterval(id);
  }, [trace]);
  return step;
}

export function SocDemo() {
  const { trace } = usePlay();
  const step = useStep(trace);
  const run = runs[trace?.kind ?? "order"];
  return (
    <div className="demo">
      <pre tabIndex={0} aria-label="Search query">{run.query}</pre>
      <div className="demo-row">
        {(Object.keys(runs) as (keyof typeof runs)[]).map((k) => (
          <button key={k} type="button" aria-pressed={trace?.kind === k} onClick={() => runTrace(k)}>{runs[k].label}</button>
        ))}
      </div>
      <ol className="trace" aria-live="polite">
        {run.rows.map(([host, event], i) => (
          <li key={host} data-state={i >= step ? "wait" : trace?.kind === "takeover" && !trace.approved ? "alert" : "ok"}>
            <strong>{host}</strong> <span>{i < step ? event : trace ? "searching" : "waiting"}</span>
          </li>
        ))}
      </ol>
      <div role="status">
        {step >= 3 && trace && (
          <>
            <p>{trace.approved ? "Account locked, session ended, and every step logged." : run.done}</p>
            {trace.kind === "takeover" && !trace.approved && (
              <button type="button" className="kill" onClick={() => { play.set({ trace: { ...trace, approved: true } }); sfx.collect(); }}>Approve the lockout</button>
            )}
          </>
        )}
      </div>
      <p className="meta">Simulated events.</p>
    </div>
  );
}
