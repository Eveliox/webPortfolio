import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Not Found",
  description: "This path does not exist. Return home.",
};

export default function NotFound() {
  return (
    <main id="main" className="lost">
      <h1>404</h1>
      <p>Nothing is racked in this slot. The page may have moved.</p>
      <Link href="/" className="block-link">
        Back to the tour
      </Link>
    </main>
  );
}
