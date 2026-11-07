export type RiskLevel = "high" | "moderate" | "low";

export interface Vitals {
  systolic: number;
  hba1c: number;
}

export interface Hotspot {
  /** percent position over the fundus image */
  x: number;
  y: number;
  /** radius as percent of image width */
  r: number;
  /** 0..1 */
  intensity: number;
}

export interface DiagnosticResult {
  id: string;
  dr: number;
  glaucoma: number;
  amd: number;
  risk: RiskLevel;
  confidence: number;
  hotspots: Hotspot[];
}

export interface HistoryPoint {
  label: string;
  dr: number;
  glaucoma: number;
  amd: number;
  systolic: number;
  hba1c: number;
}

export interface Patient {
  id: string;
  name: string;
  caseLabel: string;
  age: number;
  sex: "M" | "F";
  diabetesYears: number;
  vitals: Vitals;
  result: DiagnosticResult;
  history: HistoryPoint[];
}

export const HIGH_RISK_THRESHOLD = 60;
export const MODERATE_RISK_THRESHOLD = 25;

/** Risk tier is driven by the highest disease probability. */
export function classifyRisk(dr: number, glaucoma: number, amd: number): RiskLevel {
  const peak = Math.max(dr, glaucoma, amd);
  if (peak >= HIGH_RISK_THRESHOLD) return "high";
  if (peak >= MODERATE_RISK_THRESHOLD) return "moderate";
  return "low";
}

export const RISK_COPY: Record<RiskLevel, { title: string; message: string; action: string }> = {
  high: {
    title: "High Risk",
    message:
      "Critical threat of vision loss within 6-months. Schedule urgent ophthalmologist triage within 14 days.",
    action: "Urgent triage ≤ 14 days",
  },
  moderate: {
    title: "Moderate Risk",
    message: "Early microvascular mutations found. Mandatory follow-up required in 6 months.",
    action: "Follow-up in 6 months",
  },
  low: {
    title: "Low Risk",
    message: "Retinal layer parameters nominal. Routine annual screening recommended.",
    action: "Annual screening",
  },
};

export const TIMELINE_LABELS = ["12 Months Ago", "6 Months Ago", "Current Evaluation"] as const;

/** Vessel bifurcation / lesion-prone coordinates on the reference fundus image. */
const LESION_SITES: Array<{ x: number; y: number }> = [
  { x: 72, y: 33 },
  { x: 80, y: 57 },
  { x: 60, y: 73 },
  { x: 45, y: 30 },
  { x: 40, y: 48 },
  { x: 55, y: 62 },
  { x: 30, y: 65 },
  { x: 64, y: 18 },
  { x: 26, y: 38 },
  { x: 76, y: 45 },
];

function makeHistory(rows: Array<[number, number, number, number, number]>): HistoryPoint[] {
  return rows.map(([dr, glaucoma, amd, systolic, hba1c], i) => ({
    label: TIMELINE_LABELS[i] ?? "",
    dr,
    glaucoma,
    amd,
    systolic,
    hba1c,
  }));
}

export const PATIENTS: Patient[] = [
  {
    id: "P-1001",
    name: "John Doe",
    caseLabel: "Progressed Case",
    age: 58,
    sex: "M",
    diabetesYears: 14,
    vitals: { systolic: 152, hba1c: 9.8 },
    result: {
      id: "P-1001-baseline",
      dr: 84,
      glaucoma: 12,
      amd: 5,
      risk: "high",
      confidence: 96.4,
      hotspots: [
        { x: 72, y: 33, r: 15, intensity: 0.95 },
        { x: 80, y: 57, r: 12, intensity: 0.9 },
        { x: 60, y: 73, r: 12, intensity: 0.85 },
        { x: 45, y: 30, r: 10, intensity: 0.7 },
        { x: 40, y: 48, r: 13, intensity: 0.8 },
        { x: 55, y: 62, r: 9, intensity: 0.65 },
        { x: 30, y: 65, r: 8, intensity: 0.55 },
      ],
    },
    history: makeHistory([
      [38, 8, 3, 132, 7.4],
      [61, 10, 4, 141, 8.6],
      [84, 12, 5, 152, 9.8],
    ]),
  },
  {
    id: "P-1002",
    name: "Jane Smith",
    caseLabel: "Stable Case",
    age: 46,
    sex: "F",
    diabetesYears: 5,
    vitals: { systolic: 119, hba1c: 5.6 },
    result: {
      id: "P-1002-baseline",
      dr: 8,
      glaucoma: 4,
      amd: 3,
      risk: "low",
      confidence: 98.1,
      hotspots: [
        { x: 76, y: 45, r: 7, intensity: 0.28 },
        { x: 40, y: 48, r: 6, intensity: 0.2 },
      ],
    },
    history: makeHistory([
      [9, 4, 3, 118, 5.6],
      [8, 4, 3, 120, 5.7],
      [8, 4, 3, 119, 5.6],
    ]),
  },
  {
    id: "P-1003",
    name: "Arjun Rao",
    caseLabel: "Monitoring Case",
    age: 63,
    sex: "M",
    diabetesYears: 9,
    vitals: { systolic: 138, hba1c: 7.8 },
    result: {
      id: "P-1003-baseline",
      dr: 46,
      glaucoma: 28,
      amd: 14,
      risk: "moderate",
      confidence: 93.7,
      hotspots: [
        { x: 72, y: 33, r: 10, intensity: 0.6 },
        { x: 76, y: 45, r: 9, intensity: 0.7 },
        { x: 55, y: 62, r: 8, intensity: 0.5 },
        { x: 40, y: 48, r: 9, intensity: 0.45 },
      ],
    },
    history: makeHistory([
      [22, 18, 9, 128, 6.9],
      [34, 24, 12, 134, 7.4],
      [46, 28, 14, 138, 7.8],
    ]),
  },
];

export function getPatient(id: string): Patient {
  return PATIENTS.find((p) => p.id === id) ?? PATIENTS[0]!;
}

export function patientOptionLabel(p: Patient) {
  return `${p.name} [ID: ${p.id}] - ${p.caseLabel}`;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/**
 * Mock inference: randomised outputs, nudged by the entered vitals so the
 * simulated result reacts to intake data.
 */
export function simulateDiagnostics(vitals: Vitals, rng: () => number = Math.random): DiagnosticResult {
  const between = (a: number, b: number) => a + rng() * (b - a);
  const glycemic = ((clamp(vitals.hba1c, 4, 14) - 4) / 10) * 70;
  const pressure = ((clamp(vitals.systolic, 90, 200) - 110) / 90) * 20;

  const dr = Math.round(clamp(glycemic + pressure + between(-12, 18), 1, 99));
  const glaucoma = Math.round(clamp(between(2, 30) + pressure * 0.6, 1, 99));
  const amd = Math.round(clamp(between(2, 26), 1, 99));

  const count = Math.max(1, Math.round((dr / 100) * 7 + between(0, 2)));
  const sites = [...LESION_SITES].sort(() => rng() - 0.5).slice(0, count);
  const hotspots = sites.map((s) => ({
    x: s.x,
    y: s.y,
    r: Math.round(between(6, 14)),
    intensity: clamp(dr / 100 + between(-0.15, 0.2), 0.2, 1),
  }));

  return {
    id: `sim-${Date.now()}-${Math.round(rng() * 1e6)}`,
    dr,
    glaucoma,
    amd,
    risk: classifyRisk(dr, glaucoma, amd),
    confidence: Math.round(between(88, 99) * 10) / 10,
    hotspots,
  };
}
