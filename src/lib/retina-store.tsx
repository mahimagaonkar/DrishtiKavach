import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";

import {
  RISK_COPY,
  getPatient,
  simulateDiagnostics,
  type DiagnosticResult,
  type HistoryPoint,
  type Patient,
  type Vitals,
} from "@/lib/retina-data";

type UploadState =
  | { status: "idle" }
  | { status: "processing"; name: string }
  | { status: "ready"; name: string; url: string; sizeKb: number };

interface RetinaState {
  patient: Patient;
  vitals: Vitals;
  result: DiagnosticResult;
  history: HistoryPoint[];
  running: boolean;
  upload: UploadState;
  selectPatient: (id: string) => void;
  setVitals: (v: Partial<Vitals>) => void;
  uploadImage: (file: File) => void;
  clearImage: () => void;
  runDiagnostics: () => void;
}

const RetinaContext = createContext<RetinaState | null>(null);

export function RetinaProvider({ children }: { children: ReactNode }) {
  const [patientId, setPatientId] = useState("P-1001");
  const patient = getPatient(patientId);
  const [vitals, setVitalsState] = useState<Vitals>(patient.vitals);
  const [result, setResult] = useState<DiagnosticResult>(patient.result);
  const [history, setHistory] = useState<HistoryPoint[]>(patient.history);
  const [running, setRunning] = useState(false);
  const [upload, setUpload] = useState<UploadState>({ status: "idle" });
  const timers = useRef<number[]>([]);
  const vitalsRef = useRef(vitals);
  vitalsRef.current = vitals;

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const selectPatient = useCallback((id: string) => {
    const p = getPatient(id);
    setPatientId(p.id);
    setVitalsState(p.vitals);
    setResult(p.result);
    setHistory(p.history);
    setRunning(false);
  }, []);

  const setVitals = useCallback((v: Partial<Vitals>) => {
    setVitalsState((prev) => ({ ...prev, ...v }));
  }, []);

  const uploadImage = useCallback((file: File) => {
    setUpload({ status: "processing", name: file.name });
    const url = URL.createObjectURL(file);
    const t = window.setTimeout(() => {
      setUpload({ status: "ready", name: file.name, url, sizeKb: Math.round(file.size / 1024) });
      toast.success("Fundus image preprocessed", {
        description: "Normalised, vessel-enhanced and ready for inference.",
      });
    }, 1600);
    timers.current.push(t);
  }, []);

  const clearImage = useCallback(() => setUpload({ status: "idle" }), []);

  const runDiagnostics = useCallback(() => {
    setRunning(true);
    const t = window.setTimeout(() => {
      const currentVitals = vitalsRef.current;
      const next = simulateDiagnostics(currentVitals);
      setResult(next);
      setHistory((h) =>
        h.map((pt, i) =>
          i === h.length - 1
            ? { ...pt, dr: next.dr, glaucoma: next.glaucoma, amd: next.amd, ...currentVitals }
            : pt,
        ),
      );
      toast(`Assessment complete · ${RISK_COPY[next.risk].title}`, {
        description: `DR ${next.dr}% · Glaucoma ${next.glaucoma}% · AMD ${next.amd}%`,
      });
      setRunning(false);
    }, 2000);
    timers.current.push(t);
  }, []);

  const value = useMemo(
    () => ({
      patient,
      vitals,
      result,
      history,
      running,
      upload,
      selectPatient,
      setVitals,
      uploadImage,
      clearImage,
      runDiagnostics,
    }),
    [patient, vitals, result, history, running, upload, selectPatient, setVitals, uploadImage, clearImage, runDiagnostics],
  );

  return <RetinaContext.Provider value={value}>{children}</RetinaContext.Provider>;
}

export function useRetina() {
  const ctx = useContext(RetinaContext);
  if (!ctx) throw new Error("useRetina must be used within RetinaProvider");
  return ctx;
}
