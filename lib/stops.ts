// The tour route. Each stop is a place in the voxel world and a section of the page.
export type StopId =
  | "gate" | "start" | "about" | "education"
  | "roofed" | "caley" | "county" | "init" | "fiu"
  | "soc" | "relay" | "rag" | "alpaca" | "campus" | "data"
  | "security" | "cloud" | "code" | "hardware"
  | "contact";

export type Stop = {
  id: StopId;
  x: number;
  z: number;
  /** World units that should fit in the clear area of the screen. */
  span: number;
  /** Start looking straight down. */
  plan?: boolean;
  title?: string;
  note?: string;
  group: string;
};

export const STEP = 58;

const route: Omit<Stop, "x" | "z">[] = [
  { id: "gate", span: 50, plan: true, group: "start" },
  { id: "start", span: 54, title: "Software Engineer", note: "Miami, FL", group: "start" },
  { id: "about", span: 42, title: "Server room", note: "Mind the cables", group: "about" },
  { id: "education", span: 42, title: "FIU, then FSU", note: "Computer science, then cybersecurity", group: "about" },
  { id: "roofed", span: 42, title: "Roofed", note: "From satellite photo to signed job", group: "experience" },
  { id: "caley", span: 40, title: "Caley Insurance", note: "Five offices, six apps", group: "experience" },
  { id: "county", span: 40, title: "Miami-Dade County", note: "Databricks and forecasts", group: "experience" },
  { id: "init", span: 40, title: "INIT Build", note: "Ten engineers, one launch", group: "experience" },
  { id: "fiu", span: 40, title: "FIU classrooms", note: "Two years of AV and IT", group: "experience" },
  { id: "soc", span: 42, title: "Autonomous SOC Lab", note: "Follow one trace across three hosts", group: "projects" },
  { id: "relay", span: 42, title: "Relay", note: "Drag the yellow line", group: "projects" },
  { id: "rag", span: 40, title: "Biomedical RAG", note: "Ask the shelf a question", group: "projects" },
  { id: "alpaca", span: 42, title: "AlpacaAgents", note: "Hit the red button", group: "projects" },
  { id: "campus", span: 42, title: "PantherAI and Azul", group: "projects" },
  { id: "data", span: 42, title: "Pipelines and property", group: "projects" },
  { id: "security", span: 46, title: "Security and monitoring", group: "tools" },
  { id: "cloud", span: 46, title: "Cloud and delivery", group: "tools" },
  { id: "code", span: 46, title: "Languages and data", group: "tools" },
  { id: "hardware", span: 46, title: "Endpoints and hardware", group: "tools" },
  { id: "contact", span: 40, title: "Say hello", group: "contact" },
];

// Gate and start share a location; after that the route is a staircase.
export const stops: Stop[] = route.map((s, i) => {
  const n = Math.max(0, i - 1);
  return { ...s, x: Math.ceil(n / 2) * STEP, z: Math.floor(n / 2) * STEP };
});

/** Tools that have a model in the world: offset from their stop, and where the floor label goes. */
export const landmarks: Record<string, { stop: StopId; x: number; z: number; label: string; text?: [number, number] }> = {
  splunk: { stop: "security", x: -2, z: -7, label: "Splunk" },
  wireshark: { stop: "security", x: -9, z: 7, label: "Wireshark" },
  nmap: { stop: "security", x: 3, z: 8, label: "Nmap" },
  fortinet: { stop: "security", x: 13, z: 3, label: "Fortinet" },
  docker: { stop: "cloud", x: -7, z: -1, label: "Docker", text: [-16, 4.6] },
  ec2: { stop: "cloud", x: 9, z: -8, label: "AWS EC2", text: [5, -6] },
  actions: { stop: "cloud", x: -2, z: 11, label: "GitHub Actions", text: [-12, 12.6] },
  linux: { stop: "cloud", x: 12, z: 5, label: "Linux" },
  postgres: { stop: "code", x: -8, z: -6, label: "PostgreSQL" },
  react: { stop: "code", x: 8, z: -8, label: "React", text: [2, -2.4] },
  python: { stop: "code", x: -8, z: 9, label: "Python", text: [-13, 12.4] },
  java: { stop: "code", x: 10, z: 7, label: "Java", text: [7, 13] },
  pi: { stop: "hardware", x: -7, z: 7, label: "Raspberry Pi", text: [-12, 13] },
  printer: { stop: "hardware", x: -7, z: -8, label: "3D printing" },
  sccm: { stop: "hardware", x: 8, z: -6, label: "Intune and SCCM", text: [3.4, 1.4] },
  arduino: { stop: "hardware", x: 9, z: 8, label: "Arduino", text: [6, 12.2] },
};

/** Small floor labels for things that are not tools. */
export const signs: { stop: StopId; x: number; z: number; label: string }[] = [
  { stop: "soc", x: -13, z: 9, label: "web-01" },
  { stop: "soc", x: -4, z: 9, label: "app-02" },
  { stop: "soc", x: 5, z: 9, label: "pay-01" },
];
