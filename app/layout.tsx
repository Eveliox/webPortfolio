import type { Metadata, Viewport } from "next";
import { grotesk } from "@/lib/fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://eveliogonzalez.com"),
  title: {
    default: "Evelio Gonzalez — Software Engineer",
    template: "%s · Evelio Gonzalez",
  },
  description:
    "Full-stack engineer studying cybersecurity at Florida State. Take a 3D tour of the work, or read it on one page. Looking for Summer 2027 internships.",
  applicationName: "Evelio Gonzalez",
  authors: [{ name: "Evelio Gonzalez" }],
  creator: "Evelio Gonzalez",
  keywords: [
    "Evelio Gonzalez",
    "Software Engineer",
    "Computer Science",
    "FIU",
    "Florida International University",
    "FSU",
    "Florida State University",
    "Software Engineering Internship",
    "Full Stack Developer",
    "Cybersecurity",
    "Splunk",
    "Miami",
  ],
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://eveliogonzalez.com",
    title: "Evelio Gonzalez — Software Engineer",
    description:
      "Full-stack engineer studying cybersecurity at Florida State. Looking for Summer 2027 internships.",
    siteName: "Evelio Gonzalez",
  },
  twitter: {
    card: "summary_large_image",
    title: "Evelio Gonzalez",
    description:
      "Full-stack engineer studying cybersecurity at Florida State.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};


export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={grotesk.variable}
    >
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
