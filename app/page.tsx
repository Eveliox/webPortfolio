import { Hud } from "@/components/world/Hud";
import { Tour } from "@/components/world/Tour";
import { personal, hero } from "@/lib/data";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: personal.name,
  email: personal.email,
  url: "https://eveliogonzalez.com",
  sameAs: [personal.github, personal.linkedin],
  jobTitle: "Software Engineer",
  description: hero.tagline,
  address: {
    "@type": "PostalAddress",
    addressLocality: "Miami",
    addressRegion: "FL",
    addressCountry: "US",
  },
  alumniOf: {
    "@type": "CollegeOrUniversity",
    name: "Florida International University",
  },
};

// One long walk through a voxel data centre. The world is decoration; the page is plain HTML.
export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Hud />
      <main id="main">
        <Tour />
      </main>
    </>
  );
}
