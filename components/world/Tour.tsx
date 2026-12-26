import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { EmailAddress, EmailLink } from "@/components/EmailLink";
import { caseStudies } from "@/lib/case-studies";
import { certifications, education, experience, hero, inProgress, intro, personal, projects, toolkit, type Project } from "@/lib/data";
import type { StopId } from "@/lib/stops";
import { AlpacaDemo, RagDemo, RelayDemo, SocDemo } from "./Demos";
import { ToolList } from "./ToolList";

function Stop({ id, children }: { id: StopId; children: ReactNode }) {
  return (
    <section id={id} className="stop">
      <div className="panel">{children}</div>
    </section>
  );
}

export function Arrow() {
  return (
    <svg className="arrow" viewBox="0 0 7 7" aria-hidden="true" shapeRendering="crispEdges">
      <path d="M0 3h7v1H0zM4 1h1v5H4zM5 2h1v3H5zM3 0h1v1H3zM3 6h1v1H3z" />
    </svg>
  );
}

function Out({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}<span className="sr-only"> (opens in new tab)</span>
    </a>
  );
}

function Job({ id, index }: { id: StopId; index: number }) {
  const job = experience[index];
  return (
    <Stop id={id}>
      <h2>{job.company}</h2>
      <p className="meta">{[job.role, job.period.replace("—", "to")].filter(Boolean).join(", ")}</p>
      <p className="lead">{job.line}</p>
      <ul className="points">{job.bullets.map((b) => <li key={b}>{b}</li>)}</ul>
    </Stop>
  );
}

function ProjectBody({ project, children }: { project: Project; children?: ReactNode }) {
  const study = caseStudies.find((s) => s.project === project);
  return (
    <>
      <h2>{project.name}</h2>
      <p className="lead">{project.line}</p>
      {children}
      <p className="meta">{project.tech.join(", ")}</p>
      <p className="links">
        {study && <Link className="block-link" href={`/projects/${study.slug}`}>Read the case study <Arrow /></Link>}
        {project.liveUrl && <Out href={project.liveUrl}>Live site</Out>}
        {project.github && <Out href={project.github}>Source code</Out>}
      </p>
    </>
  );
}

const by = (name: string) => projects.find((p) => p.visual === name)!;

export function Tour() {
  return (
    <>
      <section id="gate" className="stop gate">
        <div className="gate-text">
          <h1>Evelio<br />Gonzalez</h1>
          <p>Full-stack engineer. Cybersecurity student. Fond of a tidy server rack.</p>
          <div className="gate-links">
            <a className="block-link" href="#start">Power on <Arrow /></a>
            <Link className="block-link quiet" href="/quick">Quick view</Link>
          </div>
        </div>
      </section>

      <Stop id="start">
        <p className="lead">{hero.tagline}</p>
        <p>{hero.status}</p>
        <p className="links">
          <a className="block-link" href={personal.resume} target="_blank" rel="noopener noreferrer">
            Résumé <Arrow /><span className="sr-only"> (opens in new tab)</span>
          </a>
          <a href="#contact">Contact</a>
        </p>
        <p className="meta">Scroll, or use the left and right arrow keys, to ride along. Every stop hides a spinning cube.</p>
      </Stop>

      <Stop id="about">
        <Image className="portrait" src="/headshot.jpg" alt="Evelio Gonzalez" width={96} height={96} />
        <h2>About</h2>
        <p className="lead">{intro.line}</p>
        <ul className="points">{intro.points.map((p) => <li key={p}>{p}</li>)}</ul>
      </Stop>

      <Stop id="education">
        <h2>Education</h2>
        {education.map((e) => (
          <div key={e.school} className="entry">
            <h3>{e.school}</h3>
            <p>{e.degree}</p>
            <p className="meta">{e.graduation}, {e.location}</p>
          </div>
        ))}
        <h2 className="second">Certifications</h2>
        <ul className="plain">
          {certifications.map((c) => <li key={c.title}>{c.title}{c.year && <span className="meta"> {c.year}</span>}</li>)}
        </ul>
        <h3>In progress</h3>
        <ul className="plain">{inProgress.map((c) => <li key={c}>{c}</li>)}</ul>
      </Stop>

      <Job id="roofed" index={0} />
      <Job id="caley" index={1} />
      <Job id="county" index={2} />
      <Job id="init" index={3} />
      <Job id="fiu" index={4} />

      <Stop id="soc"><ProjectBody project={by("soc")}><SocDemo /></ProjectBody></Stop>

      <Stop id="relay"><ProjectBody project={by("relay")}><RelayDemo /></ProjectBody></Stop>
      <Stop id="rag"><ProjectBody project={by("research")}><RagDemo /></ProjectBody></Stop>
      <Stop id="alpaca"><ProjectBody project={by("trading")}><AlpacaDemo /></ProjectBody></Stop>
      <Stop id="campus">
        <ProjectBody project={by("campus")} />
        <hr />
        <ProjectBody project={by("studio")} />
      </Stop>
      <Stop id="data">
        <ProjectBody project={by("pipeline")} />
        <hr />
        <ProjectBody project={by("property")} />
      </Stop>

      {toolkit.map((t) => (
        <Stop key={t.id} id={t.id}>
          <h2>{t.title}</h2>
          <p className="meta">Pick a highlighted tool to go see it.</p>
          {t.groups.map((g) => (
            <div key={g.name} className="entry">
              <h3>{g.name}</h3>
              <ToolList items={g.items} />
            </div>
          ))}
        </Stop>
      ))}

      <Stop id="contact">
        <h2>Let’s talk</h2>
        <p className="lead">{hero.status}</p>
        <EmailLink className="block-link"><EmailAddress /> <Arrow /></EmailLink>
        <p className="links">
          <Out href={personal.github}>GitHub</Out>
          <Out href={personal.linkedin}>LinkedIn</Out>
          <Out href={personal.resume}>Résumé</Out>
        </p>
        <p className="meta">© 2026 {personal.name}. <a href="#gate">Back to the start</a></p>
      </Stop>
    </>
  );
}
