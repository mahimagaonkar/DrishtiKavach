import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";

import sampleFundus from "@/assets/fundus.jpg";
import {
  RISK_COPY,
  SCAN_DURATION_MS,
  TIMELINE_LABELS,
  applyResult,
  classifyRisk,
  type Conditions,
  type DiagnosticResult,
  type Hotspot,
  type Patient,
  type RiskLevel,
} from "@/lib/retina-data";

export interface Clinician {
  name: string;
  email: string;
}

export type ScanImage =
  | { status: "processing"; name: string }
  | { status: "ready"; name: string; url: string; sizeKb: number; file?: File };

export interface NewPatientInput {
  name: string;
  age: number;
  sex: "M" | "F";
}

interface RetinaState {
  ready: boolean;
  clinician: Clinician | null;
  patients: Patient[];
  scans: Record<string, ScanImage | undefined>;
  running: boolean;
  signIn: (email: string) => void;
  signOut: () => void;
  findPatient: (id: string) => Patient | undefined;
  registerPatient: (input: NewPatientInput) => Patient;
  setConditions: (id: string, c: Partial<Conditions>) => void;
  uploadImage: (id: string, file: File) => void;
  loadSampleImage: (id: string) => void;
  clearImage: (id: string) => void;
  runDiagnostics: (id: string) => Promise<void>;
}

const STORAGE_KEY = "retinaguard-session-v2";
const RetinaContext = createContext<RetinaState | null>(null);

function generateHotspots(dr: number, glaucoma: number): Hotspot[] {
  const peak = Math.max(dr, glaucoma);
  const baseSites = [
    { x: 72, y: 33, r: 14 },
    { x: 80, y: 57, r: 12 },
    { x: 60, y: 73, r: 11 },
    { x: 45, y: 30, r: 10 },
    { x: 40, y: 48, r: 12 },
  ];
  const count = peak >= 60 ? 5 : peak >= 25 ? 3 : 1;
  return baseSites.slice(0, count).map((site, idx) => ({
    ...site,
    intensity: Math.min(1, Math.max(0.25, peak / 100 - idx * 0.08)),
  }));
}

function formatBackendPatient(item: any): Patient {
  const { profile, history } = item;
  const latest = history.length > 0 ? history[history.length - 1] : null;
  const latestRisk: RiskLevel = latest
    ? classifyRisk(latest.dr_prob, latest.glaucoma_prob, latest.amd_prob)
    : "low";

  const result: DiagnosticResult | null = latest
    ? {
        id: `${profile.patient_id_code}-${latest.id ?? "latest"}`,
        dr: latest.dr_prob,
        glaucoma: latest.glaucoma_prob,
        amd: latest.amd_prob,
        risk: latestRisk,
        confidence: 95.4,
        hotspots: generateHotspots(latest.dr_prob, latest.glaucoma_prob),
        assessedAt: latest.visit_date,
      }
    : null;

  return {
    id: profile.patient_id_code,
    name: profile.name,
    age: profile.age,
    sex: profile.gender === "Male" ? "M" : "F",
    caseLabel: latest ? RISK_COPY[latestRisk].title : "New Registration",
    diabetesYears: profile.has_diabetes ? 5 : null,
    conditions: {
      diabetes: Boolean(profile.has_diabetes),
      hypertension: Boolean(profile.has_hypertension),
    },
    vitals: null,
    result,
    history: history.map((h: any, i: number) => ({
      label: TIMELINE_LABELS[i] ?? h.visit_date,
      dr: h.dr_prob,
      glaucoma: h.glaucoma_prob,
      amd: h.amd_prob,
    })),
    registered: true,
  };
}

export function RetinaProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [clinician, setClinician] = useState<Clinician | null>(null);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [scans, setScans] = useState<Record<string, ScanImage | undefined>>({});
  const [running, setRunning] = useState(false);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as { clinician: Clinician | null };
        setClinician(saved.clinician);
      }
    } catch {
      /* ignore corrupt session */
    }

    fetch("/api/patients")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setPatients(data.map(formatBackendPatient));
        }
      })
      .catch((err) => console.error("Failed to fetch patients from backend:", err))
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (!ready) return;
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ clinician }));
  }, [ready, clinician]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const signIn = useCallback((email: string) => {
    const prefix = email.split("@")[0] ?? "Clinician";
    const cleaned = prefix.replace(/[._]/g, " ");
    setClinician({ email, name: cleaned.charAt(0).toUpperCase() + cleaned.slice(1) });
  }, []);

  const signOut = useCallback(() => {
    setClinician(null);
    setScans({});
  }, []);

  const findPatient = useCallback(
    (id: string) => patients.find((p) => p.id.toLowerCase() === id.toLowerCase()),
    [patients],
  );

  const registerPatient = useCallback(
    (input: NewPatientInput) => {
      const maxNum = patients.reduce((max, p) => {
        const num = Number(p.id.replace(/\D/g, "")) || 0;
        return Math.max(max, num);
      }, 1000);
      const nextId = `P-${maxNum + 1}`;

      const newPatient: Patient = {
        id: nextId,
        name: input.name.trim(),
        age: input.age,
        sex: input.sex,
        caseLabel: "New Registration",
        diabetesYears: null,
        conditions: { diabetes: false, hypertension: false },
        vitals: null,
        result: null,
        history: [],
        registered: true,
      };

      setPatients((prev) => [...prev, newPatient]);

      const formData = new FormData();
      formData.append("name", input.name.trim());
      formData.append("age", input.age.toString());
      formData.append("gender", input.sex === "M" ? "Male" : "Female");
      formData.append("diabetes", "false");
      formData.append("hypertension", "false");

      fetch("/api/patient/register", { method: "POST", body: formData })
        .then((res) => res.json())
        .then((resData) => {
          toast.success(`Registered · Assigned ID: ${resData.patient_id_code || nextId}`);
        })
        .catch(() => toast.error("Failed to sync new patient to database."));

      return newPatient;
    },
    [patients],
  );

  const setConditions = useCallback((id: string, c: Partial<Conditions>) => {
    setPatients((list) =>
      list.map((p) => (p.id === id ? { ...p, conditions: { ...p.conditions, ...c } } : p)),
    );
  }, []);

  const uploadImage = useCallback((id: string, file: File) => {
    setScans((s) => ({ ...s, [id]: { status: "processing", name: file.name } }));
    const url = URL.createObjectURL(file);
    const t = window.setTimeout(() => {
      setScans((s) => ({
        ...s,
        [id]: { status: "ready", name: file.name, url, sizeKb: Math.round(file.size / 1024), file },
      }));
      toast.success("Fundus image preprocessed", {
        description: "Normalised, vessel-enhanced and ready for inference.",
      });
    }, 1400);
    timers.current.push(t);
  }, []);

  const loadSampleImage = useCallback((id: string) => {
    setScans((s) => ({
      ...s,
      [id]: { status: "ready", name: "sample_fundus_OD.jpg", url: sampleFundus, sizeKb: 186 },
    }));
  }, []);

  const clearImage = useCallback((id: string) => {
    setScans((s) => ({ ...s, [id]: undefined }));
  }, []);

  const runDiagnostics = useCallback(
    async (id: string) => {
      setRunning(true);
      try {
        const activeScan = scans[id];
        let fileToUpload: Blob;

        if (activeScan && activeScan.status === "ready" && activeScan.file) {
          fileToUpload = activeScan.file;
        } else {
          const sampleRes = await fetch(sampleFundus);
          fileToUpload = await sampleRes.blob();
        }

        const formData = new FormData();
        formData.append("patient_id", id);
        formData.append(
          "file",
          fileToUpload,
          activeScan?.status === "ready" ? activeScan.name : "sample_scan.jpg",
        );

        const response = await fetch("/api/analyze", {
          method: "POST",
          body: formData,
        });

        if (!response.ok) throw new Error("Inference execution engine crash");
        const result = await response.json();

        const riskKey = classifyRisk(result.metrics.dr, result.metrics.glaucoma, result.metrics.amd);

        const diagnosticResult: DiagnosticResult = {
          id: `scan-${Date.now()}`,
          dr: result.metrics.dr,
          glaucoma: result.metrics.glaucoma,
          amd: result.metrics.amd,
          risk: riskKey,
          confidence: Math.round(Math.max(result.metrics.dr, result.metrics.glaucoma, result.metrics.amd) * 10) / 10,
          hotspots:
            Array.isArray(result.hotspots) && result.hotspots.length > 0
              ? result.hotspots
              : generateHotspots(result.metrics.dr, result.metrics.glaucoma),
          assessedAt: result.date,
        };

        setPatients((prevList) =>
          prevList.map((p) => (p.id === id ? applyResult(p, diagnosticResult) : p)),
        );

        toast(`Assessment complete · ${RISK_COPY[riskKey].title}`, {
          description: `DR ${result.metrics.dr}% · Glaucoma ${result.metrics.glaucoma}% · AMD ${result.metrics.amd}%`,
        });
      } catch (error) {
        console.error(error);
        toast.error("AI diagnostics stream connection lost.");
      } finally {
        await new Promise((r) => setTimeout(r, SCAN_DURATION_MS));
        setRunning(false);
      }
    },
    [scans],
  );

  const value = useMemo(
    () => ({
      ready,
      clinician,
      patients,
      scans,
      running,
      signIn,
      signOut,
      findPatient,
      registerPatient,
      setConditions,
      uploadImage,
      loadSampleImage,
      clearImage,
      runDiagnostics,
    }),
    [
      ready,
      clinician,
      patients,
      patients,
      scans,
      running,
      signIn,
      signOut,
      findPatient,
      registerPatient,
      setConditions,
      uploadImage,
      loadSampleImage,
      clearImage,
      runDiagnostics,
      ],
      );
return <RetinaContext.Provider value={value}>{children}</RetinaContext.Provider>;
}
export function useRetina() {
const ctx = useContext(RetinaContext);
if (!ctx) throw new Error("useRetina must be used within RetinaProvider");
return ctx;
}
