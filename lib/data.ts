export const emailParts = {
  user: "eveliogonzalez5",
  domain: "icloud.com",
};

export const personal = {
  name: "Evelio Gonzalez",
  nameKatakana: "エベリオ",
  location: "Miami, FL",
  email: `${emailParts.user}@${emailParts.domain}`,
  github: "https://github.com/Eveliox",
  linkedin: "https://linkedin.com/in/eveliogonzalez",
  resume: "/Evelio_Gonzalez_Resume.pdf",
};

export const hero = {
  tagline: "I build full-stack products, and I secure the systems they run on.",
  status: "Looking for Summer 2027 internships in security and software engineering.",
};

export const intro = {
  line: "I like knowing how the whole thing works, from the button on the page to the rack behind it.",
  points: [
    "Studying cybersecurity in FSU’s IT master’s program, with a 4.0",
    "Computer science degree from FIU, Cum Laude",
    "Two years fixing real classrooms, networks and laptops",
    "Fluent in English and Spanish",
  ],
};

export const about = intro.line;

export type Education = {
  school: string;
  degree: string;
  graduation: string;
  location: string;
  coursework?: string[];
};

export const education: Education[] = [
  {
    school: "Florida State University",
    degree: "M.S. in Information Technology, cybersecurity concentration. GPA 4.0",
    graduation: "Expected December 2027",
    location: "Tallahassee, FL",
  },
  {
    school: "Florida International University",
    degree: "B.A. in Computer Science, Cum Laude. GPA 3.5",
    graduation: "August 2026",
    location: "Miami, FL",
    coursework: [
      "Systems Programming",
      "Software Engineering 1",
      "Data Structures",
      "Operating Systems",
    ],
  },
];

export type Experience = {
  role: string;
  company: string;
  period: string;
  location: string;
  /** The one thing to remember. */
  line: string;
  bullets: string[];
};

export const experience: Experience[] = [
  {
    role: "Founding Engineer",
    company: "Roofed",
    period: "",
    location: "",
    line: "Designed a platform that runs a roofing company from first lead to final payment.",
    bullets: [
      "Satellite measurements turn into estimates and proposals",
      "Customers sign and pay online through Stripe Connect",
      "AI-assisted messages go out in English and Spanish",
    ],
  },
  {
    role: "Full-Stack Engineer (Contract)",
    company: "Caley Insurance",
    period: "Jun 2026 — Nov 2026",
    location: "Miami, FL",
    line: "Owned six internal apps for five offices, and hardened the company’s public site.",
    bullets: [
      "20+ hours of admin work saved every month",
      "New hires get access on day one and lose it on their last",
      "Locked down site storage, fixed an injection flaw and added recovery",
    ],
  },
  {
    role: "Software Engineer Intern",
    company: "Miami-Dade County CITD",
    period: "Jan 2026 — May 2026",
    location: "Miami, FL",
    line: "Turned the county’s IT data into forecasts people could act on.",
    bullets: [
      "Observability models on Databricks, with a team of five",
      "Python models that predict how systems will behave",
      "Findings presented to county stakeholders",
    ],
  },
  {
    role: "Build Lead",
    company: "INIT Build",
    period: "Jan 2026 — May 2026",
    location: "Miami, FL",
    line: "Led 10 developers from first sprint to launch in nine weeks.",
    bullets: ["Shipped on the planned date", "20+ students used the campus pilot", "Ran planning, code review, QA and deployment"],
  },
  {
    role: "IT & Audiovisual Technician",
    company: "Florida International University",
    period: "Apr 2024 — May 2026",
    location: "Miami, FL",
    line: "Kept FIU’s classrooms, computers and accounts running for two years.",
    bullets: [
      "Solved Tier 1 and Tier 2 tickets for faculty, staff and students",
      "Pushed software and security updates with Microsoft SCCM",
      "Set up AV networks across lecture halls",
    ],
  },
];

export type ProjectVisual = "relay" | "research" | "trading" | "campus" | "pipeline" | "property" | "studio" | "soc";

export type Project = {
  name: string;
  visual: ProjectVisual;
  description: string;
  /** Plain-language version for the tour and quick view. */
  line: string;
  tech: string[];
  highlights: string[];
  github?: string;
  liveUrl?: string;
  image?: {
    src: string;
    alt: string;
  };
};

export const projects: Project[] = [
  {
    name: "Relay",
    visual: "relay",
    line: "Finds power line projects that rival utilities should be planning together. It read 700+ pages of PDFs and turned up 39 overlaps.",
    description:
      "A transmission planning coordination tool built at ShellHacks 2026 for Sperry Tech's \"Gridlock\" challenge. It maps planned grid projects across utilities and flags the ones that should be coordinated.",
    tech: [
      "Python",
      "FastAPI",
      "PostGIS",
      "React",
      "TypeScript",
      "MapLibre",
      "GitHub Actions",
      "DigitalOcean",
    ],
    highlights: [
      "Built an ETL pipeline that extracted 252 transmission projects from 700+ pages of utility planning PDFs with pdfplumber, then geocoded them by matching substation names to OpenStreetMap data through the Overpass API.",
      "Wrote an overlap engine that flags nearby cross-utility projects by haversine distance and ranks them by line proximity and in-service date gap. It found 39 coordination opportunities and matched the sponsor's reference results exactly.",
      "Designed the PostGIS schema and transactional loader behind a FastAPI REST API, with GitHub Actions CI testing against a PostGIS container before automated DigitalOcean deploys.",
    ],
    github: "https://github.com/felipetrujilllo/Shellhacks-2026",
    liveUrl: "https://relaygrid.us",
  },
  {
    name: "Biomedical Literature RAG System",
    visual: "research",
    line: "Answers medical questions using only published papers, and shows you which paper each claim came from.",
    description:
      "A full-stack research assistant that searches PubMed and answers questions only from the retrieved papers, with numbered citations back to each source.",
    tech: [
      "FastAPI",
      "Next.js",
      "TypeScript",
      "Chroma",
      "sentence-transformers",
      "Ollama",
      "Docker",
    ],
    highlights: [
      "Searches PubMed via the Entrez API, embeds papers into a Chroma vector store with sentence-transformers, and streams answers token by token from a local Ollama LLM. Every claim maps to a clickable PubMed citation.",
      "Built against swappable Protocol interfaces for the LLM, embeddings, vector store, and reranker. An MS-MARCO cross-encoder reranks the top-20 chunks, and server-side checks flag out-of-range citation numbers as hallucinations.",
      "Shipped with an insights dashboard, Docker and Vercel/Render deploy configs, and a pytest suite covering retrieval dedup and citation validation.",
    ],
    github: "https://github.com/Eveliox/Biomedical-RAG-System",
  },
  {
    name: "AlpacaAgents",
    visual: "trading",
    line: "A paper-trading bot built around one question: when should it refuse to trade?",
    description:
      "A paper-only options swing-trading system built safety-first: a scanner, a pure rules engine, an executor, and a dashboard, with no live-trading path at all.",
    tech: ["Python", "SQLite", "Alpaca API", "Polygon API", "unittest"],
    highlights: [
      "Split the system into four layers: a signal scanner, a deterministic rules engine with no I/O, an executor that reconciles broker state before acting, and a static dashboard with notifications.",
      "Nothing trades unless a kill-switch file is armed, the playbook is explicitly approved, and account state is fully reconciled. A transactional order journal, a daily-loss breaker, and a hard per-trade risk cap back that up.",
      "Covered with an offline test suite that runs the full trade lifecycle against a stateful fake broker, plus a walk-forward backtester with no look-ahead.",
    ],
    github: "https://github.com/Eveliox/AlpacaAgents",
  },
  {
    name: "PantherAI",
    visual: "campus",
    line: "A chat assistant that answers FIU students’ questions about classes, deadlines and campus services.",
    description:
      "A campus-life copilot for FIU students. Answers coursework, deadline, and campus-service questions in natural language.",
    tech: [
      "Python",
      "Flask",
      "React",
      "Node.js",
      "Gemini API",
      "ChromaDB",
      "OCR",
    ],
    highlights: [
      "Built a Flask backend that routes student questions to the Gemini LLM, with ChromaDB vector search over FIU-specific documents and OCR for extracting text from uploaded schedules and syllabi.",
      "Implemented the React chat frontend with streaming responses, conversation history, and a mobile-first layout that works from a phone between classes.",
    ],
    github: "https://github.com/roliv091/PantherAI",
  },
  {
    name: "Real-Time Market Data ETL Pipeline",
    visual: "pipeline",
    line: "Pulls in live market data around the clock and throws out bad rows before they reach the database.",
    description:
      "An always-on ETL pipeline that ingests live market data from public APIs and lands it in PostgreSQL for downstream analytics.",
    tech: ["Python", "PostgreSQL", "Apache Airflow", "Docker", "SQL"],
    highlights: [
      "Split the pipeline into modular ingest → validate → transform → load stages so any layer can be swapped, retried, or backfilled independently.",
      "Ran the pipeline under Airflow with Docker-packaged workers, using SQL-based validation to reject malformed rows before they touched the warehouse.",
    ],
    github: "https://github.com/Eveliox/Real-time-market-data-ETL-pipeline",
  },
  {
    name: "Real Estate Market Analyzer",
    visual: "property",
    line: "Gathers home listings from several sources and ranks the ones worth a closer look.",
    description:
      "A Python tool that pulls listings from multiple housing data sources, normalizes them into a comparable schema, and surfaces candidates worth deeper review.",
    tech: ["Python", "Pandas", "SQL"],
    highlights: [
      "Normalized listing fields (address, price, sqft, features) across sources with different schemas into a single Pandas dataframe for cross-source comparison.",
      "Ranked listings against configurable market signals so an investor could skip the manual spreadsheet work and go straight to promising candidates.",
    ],
    github: "https://github.com/Eveliox/Real-Estate-Market-Analyzer",
  },
  {
    name: "Azul Web Development Studio",
    visual: "studio",
    line: "My one-person web studio. I handle the calls, the design, the build and the launch.",
    description:
      "A web studio I founded and run solo. Covers brand identity, marketing site, and shipping client projects on Next.js and Vercel.",
    tech: ["Next.js", "React", "Tailwind CSS", "TypeScript", "Vercel"],
    highlights: [
      "Designed and shipped the studio's brand system, marketing site, and client intake funnel. All live at azulwebdev.com.",
      "Own every engagement end-to-end: discovery calls, design, build, and delivery. No handoffs, no subcontractors.",
    ],
    liveUrl: "https://azulwebdev.com/",
  },
  {
    name: "Autonomous SOC Lab",
    visual: "soc",
    line: "A Splunk lab that follows an attacker from the first failed login to stolen admin rights, then asks a human before it responds.",
    description:
      "A Splunk security lab that ingests simulated login and AWS CloudTrail-style events and correlates them by user, source IP, and country.",
    tech: ["Splunk", "SPL", "HTTP Event Collector", "Risk-Based Alerting", "SOAR"],
    highlights: [
      "Traces an account takeover from failed foreign logins to an administrator privilege grant.",
      "Uses risk-based alerting to turn 15 separate alerts into 2 prioritized incidents, then runs a simulated response with human approval and a full audit trail.",
    ],
  },
];

export const topProjects: ProjectVisual[] = ["soc", "relay", "research"];

export const skills = [
  {
    group: "Languages",
    items: ["Python", "TypeScript", "JavaScript", "SQL", "Java", "C", "C++"],
  },
  {
    group: "Backend & Data",
    items: [
      "FastAPI",
      "Flask",
      "Node.js",
      "PostgreSQL",
      "PostGIS",
      "Supabase",
      "Databricks",
      "REST APIs",
    ],
  },
  {
    group: "Cloud & DevOps",
    items: [
      "AWS EC2",
      "DigitalOcean",
      "Docker",
      "Linux",
      "Nginx",
      "Git",
      "GitHub Actions (CI/CD)",
    ],
  },
  {
    group: "Frontend",
    items: ["React", "Next.js", "Vite", "Tailwind CSS"],
  },
];

export const inProgress = [
  "Splunk Core Certified Power User",
  "Splunk Enterprise Certified Admin",
  "Splunk Certified Cybersecurity Defense Analyst",
  "Cisco CCNA",
];

export type Certification = {
  title: string;
  year: string;
};

export const certifications: Certification[] = [
  { title: "AWS Certified Solutions Architect – Associate", year: "" },
  { title: "Microsoft Certified: Azure Fundamentals (AZ-900)", year: "2025" },
  { title: "Microsoft Certified: Azure Data Fundamentals", year: "2025" },
  { title: "Microsoft Certified: Power BI", year: "2025" },
  { title: "Google IT Support Professional Certificate", year: "2025" },
  {
    title:
      "Codecademy: Intro to Cloud Computing · SQL · Data Structures & Algorithms · Intro to IT",
    year: "2023",
  },
];

export const nav = [
  { label: "Field notes", href: "#projects" },
  { label: "About", href: "#about" },
  { label: "Work", href: "#work" },
  { label: "Contact", href: "#contact" },
];

export type Tool = { name: string; model?: string };

const t = (names: string, models: Record<string, string> = {}): Tool[] =>
  names.split(", ").map((name) => ({ name, model: models[name] }));

// Follows the résumé. `model` names a landmark in lib/stops.ts.
export const toolkit = [
  {
    id: "security",
    title: "Security and monitoring",
    groups: [
      { name: "Monitoring and response", items: t("Splunk Enterprise Security, Splunk SOAR, Huntress, Microsoft Defender, KnowBe4", { "Splunk Enterprise Security": "splunk" }) },
      { name: "Network and testing", items: t("Wireshark, Nmap, Fortinet, Burp Suite, Nessus, Ettercap, Pentbox", { Wireshark: "wireshark", Nmap: "nmap", Fortinet: "fortinet" }) },
      { name: "Log pipelines", items: t("Cribl Stream, Splunk Universal Forwarder, Splunk Heavy Forwarder, Splunk MCP Server") },
    ],
  },
  {
    id: "cloud",
    title: "Cloud and delivery",
    groups: [
      { name: "Cloud", items: t("AWS EC2, S3, CloudFront, Route 53, DigitalOcean, Entra ID, Azure AD Connect, Azure VPN", { "AWS EC2": "ec2" }) },
      { name: "Shipping", items: t("Docker, GitHub Actions, Linux, Nginx, Git", { Docker: "docker", "GitHub Actions": "actions", Linux: "linux" }) },
    ],
  },
  {
    id: "code",
    title: "Languages and data",
    groups: [
      { name: "Languages", items: t("Python, Java, TypeScript, JavaScript, SQL, C, C++, PowerShell", { Python: "python", Java: "java" }) },
      { name: "Frontend", items: t("React, Next.js, Vite, Tailwind CSS", { React: "react" }) },
      { name: "Backend and data", items: t("PostgreSQL, PostGIS, Supabase, Databricks, FastAPI, Flask, Node.js, REST APIs", { PostgreSQL: "postgres" }) },
    ],
  },
  {
    id: "hardware",
    title: "Endpoints and hardware",
    groups: [
      { name: "IT administration", items: t("Intune and SCCM, Active Directory, Autopilot, Google Workspace, M365 Admin, Exchange Online, SharePoint, Datto RMM, Autotask, Nerdio, Salesforce", { "Intune and SCCM": "sccm" }) },
      { name: "Hardware and fabrication", items: t("Raspberry Pi, Arduino, 3D printing, SolidWorks", { "Raspberry Pi": "pi", Arduino: "arduino", "3D printing": "printer" }) },
    ],
  },
] as const;
