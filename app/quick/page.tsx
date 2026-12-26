import type { Metadata } from "next";
import Link from "next/link";
import { EmailAddress, EmailLink } from "@/components/EmailLink";
import { Arrow } from "@/components/world/Tour";
import { certifications, education, experience, hero, inProgress, personal, projects, topProjects } from "@/lib/data";
import { caseStudies } from "@/lib/case-studies";

export const metadata: Metadata = {
  title: "Quick view",
  description: "Evelio Gonzalez on one page: roles, top projects, résumé, and email.",
  alternates: { canonical: "/quick" },
};

export default function Quick() {
  return (
    <main id="main" className="quick">
      <header>
        <h1>{personal.name}</h1>
        <p className="lead">{hero.tagline}</p>
        <p>{hero.status}</p>
        <p className="links">
          <a className="block-link" href={personal.resume} target="_blank" rel="noopener noreferrer">Résumé <Arrow /><span className="sr-only"> (opens in new tab)</span></a>
          <EmailLink className="block-link"><EmailAddress /> <Arrow /></EmailLink>
        </p>
        <p className="links">
          <a href={personal.github} target="_blank" rel="noopener noreferrer">GitHub<span className="sr-only"> (opens in new tab)</span></a>
          <a href={personal.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn<span className="sr-only"> (opens in new tab)</span></a>
          <Link href="/">Take the 3D tour</Link>
        </p>
      </header>

      <section>
        <h2>Roles</h2>
        {experience.map((job) => (
          <div key={job.company} className="quick-row">
            <div>
              <h3>{job.company}</h3>
              <p className="meta">{job.role}{job.period && <><br />{job.period.replace("—", "to")}</>}</p>
            </div>
            <p>{job.line}</p>
          </div>
        ))}
      </section>

      <section>
        <h2>Top projects</h2>
        {topProjects.map((visual) => {
          const p = projects.find((p) => p.visual === visual)!;
          const study = caseStudies.find((s) => s.project === p);
          return (
            <div key={p.name} className="quick-row">
              <h3>{p.name}</h3>
              <div>
                <p>{p.line}</p>
                {(study || p.liveUrl || p.github) && <p className="links">
                  {study && <Link href={`/projects/${study.slug}`}>Case study</Link>}
                  {p.liveUrl && <a href={p.liveUrl} target="_blank" rel="noopener noreferrer">Live site<span className="sr-only"> (opens in new tab)</span></a>}
                  {p.github && <a href={p.github} target="_blank" rel="noopener noreferrer">Source code<span className="sr-only"> (opens in new tab)</span></a>}
                </p>}
              </div>
            </div>
          );
        })}
      </section>

      <section>
        <h2>Education and certifications</h2>
        {education.map((e) => (
          <div key={e.school} className="quick-row">
            <h3>{e.school}</h3>
            <p>{e.degree}<br /><span className="meta">{e.graduation}</span></p>
          </div>
        ))}
        <div className="quick-row"><h3>Earned</h3><p>{certifications[0].title}</p></div>
        <div className="quick-row"><h3>In progress</h3><p>{inProgress.join(", ")}</p></div>
      </section>
    </main>
  );
}
