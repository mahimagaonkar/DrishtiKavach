import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";

import sampleFundus from "@/assets/fundus.jpg";
import {
  PATIENTS,
  RISK_COPY,
  SCAN_DURATION_MS,
  applyResult,
  assessmentVitals,
  clinicianNameFromEmail,
  nextPatientId,
  simulateDiagnostics,
  type Conditions,
  type Patient,
} from "@/lib/retina-data";

export interface Clinician {
  name: string;
  email: string;
}

export type ScanImage =
  | { status: "processing"; name: string }
  | { status: "ready"; name: string; url: string; sizeKb: number };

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

export function RetinaProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [clinician, setClinician] = useState<Clinician | null>(null);
  const [patients, setPatients] = useState<Patient[]>(PATIENTS);
  const [scans, setScans] = useState<Record<string, ScanImage | undefined>>({});
  const [running, setRunning] = useState(false);
  const timers = useRef<number[]>([]);
  const patientsRef = useRef(patients);
  patientsRef.current = patients;

  // Restore the session after hydration so server and client render the same markup.
  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as { clinician: Clinician | null; patients: Patient[] };
        setClinician(saved.clinician);
        if (Array.isArray(saved.patients) && saved.patients.length) setPatients(saved.patients);
      }
    } catch {
      /* ignore corrupt session */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ clinician, patients }));
  }, [ready, clinician, patients]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const signIn = useCallback((email: string) => {
    setClinician({ email, name: clinicianNameFromEmail(email) });
  }, []);

  const signOut = useCallback(() => {
    setClinician(null);
    setScans({});
  }, []);

  const findPatient = useCallback((id: string) => patients.find((p) => p.id === id), [patients]);

  const registerPatient = useCallback((input: NewPatientInput) => {
    const p: Patient = {
      id: nextPatientId(patientsRef.current),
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
    patientsRef.current = [...patientsRef.current, p];
    setPatients(patientsRef.current);
    return p;
  }, []);

  const setConditions = useCallback((id: string, c: Partial<Conditions>) => {
    setPatients((list) => list.map((p) => (p.id === id ? { ...p, conditions: { ...p.conditions, ...c } } : p)));
  }, []);

  const uploadImage = useCallback((id: string, file: File) => {
    setScans((s) => ({ ...s, [id]: { status: "processing", name: file.name } }));
    const url = URL.createObjectURL(file);
    const t = window.setTimeout(() => {
      setScans((s) => ({ ...s, [id]: { status: "ready", name: file.name, url, sizeKb: Math.round(file.size / 1024) } }));
      toast.success("Fundus image preprocessed", { description: "Normalised, vessel-enhanced and ready for inference." });
    }, 1400);
    timers.current.push(t);
  }, []);

  const loadSampleImage = useCallback((id: string) => {
    setScans((s) => ({ ...s, [id]: { status: "ready", name: "sample_fundus_OD.jpg", url: sampleFundus, sizeKb: 186 } }));
  }, []);

  const clearImage = useCallback((id: string) => {
    setScans((s) => ({ ...s, [id]: undefined }));
  }, []);

  const runDiagnostics = useCallback(
    (id: string) =>
      new Promise<void>((resolve) => {
        setRunning(true);
        const t = window.setTimeout(() => {
          const patient = patientsRef.current.find((p) => p.id === id);
          if (patient) {
            const next = { ...simulateDiagnostics(assessmentVitals(patient)), assessedAt: new Date().toISOString() };
            patientsRef.current = patientsRef.current.map((p) => (p.id === id ? applyResult(p, next) : p));
            setPatients(patientsRef.current);
            toast(`Assessment complete · ${RISK_COPY[next.risk].title}`, {
              description: `DR ${next.dr}% · Glaucoma ${next.glaucoma}% · AMD ${next.amd}%`,
            });
          }
          setRunning(false);
          resolve();
        }, SCAN_DURATION_MS);
        timers.current.push(t);
      }),
    [],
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
    [ready, clinician, patients, scans, running, signIn, signOut, findPatient, registerPatient, setConditions, uploadImage, loadSampleImage, clearImage, runDiagnostics],
  );

  return <RetinaContext.Provider value={value}>{children}</RetinaContext.Provider>;
}

export function useRetina() {
  const ctx = useContext(RetinaContext);
  if (!ctx) throw new Error("useRetina must be used within RetinaProvider");
  return ctx;
}
