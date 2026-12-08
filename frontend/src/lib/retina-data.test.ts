import { describe, expect, it } from "vitest";

import {
  PATIENTS,
  SCAN_DURATION_MS,
  applyResult,
  assessmentVitals,
  classifyRisk,
  getPatient,
  nextPatientId,
  searchPatients,
  simulateDiagnostics,
  vitalsFromConditions,
} from "@/lib/retina-data";

describe("patient presets", () => {
  it("John Doe (progressed) loads high risk with DR 84 / Glaucoma 12 / AMD 5", () => {
    const r = getPatient("P-1001").result;
    expect([r?.risk, r?.dr, r?.glaucoma, r?.amd]).toEqual(["high", 84, 12, 5]);
  });

  it("John Doe history trends upward", () => {
    const dr = getPatient("P-1001").history.map((h) => h.dr);
    expect(dr).toEqual([...dr].sort((a, b) => a - b));
    expect(new Set(dr).size).toBe(3);
  });

  it("Jane Smith (stable) loads low risk with DR 8 / Glaucoma 4 / AMD 3", () => {
    const r = getPatient("P-1002").result;
    expect([r?.risk, r?.dr, r?.glaucoma, r?.amd]).toEqual(["low", 8, 4, 3]);
  });

  it("existing patients use lab values from their records", () => {
    expect(assessmentVitals(getPatient("P-1001"))).toEqual({ systolic: 152, hba1c: 9.8 });
  });
});

describe("classifyRisk", () => {
  it("is high at 60% or more", () => expect(classifyRisk(60, 0, 0)).toBe("high"));
  it("is moderate between 25% and 59%", () => expect(classifyRisk(10, 59, 3)).toBe("moderate"));
  it("is low below 25%", () => expect(classifyRisk(24, 4, 3)).toBe("low"));
});

describe("simulateDiagnostics", () => {
  it("assigns the tier that matches its own probabilities", () => {
    const r = simulateDiagnostics({ systolic: 150, hba1c: 11 }, () => 0.5);
    expect(r.risk).toBe(classifyRisk(r.dr, r.glaucoma, r.amd));
  });
});

describe("scanning workflow", () => {
  it("the full-screen scan runs for 3 seconds", () => expect(SCAN_DURATION_MS).toBe(3000));

  it("finds a patient by exact ID", () => {
    expect(searchPatients(PATIENTS, "P-1002").map((p) => p.id)).toEqual(["P-1002"]);
  });

  it("finds a patient by ID number without the prefix", () => {
    expect(searchPatients(PATIENTS, "1003").map((p) => p.id)).toEqual(["P-1003"]);
  });

  it("gives a new patient the next free ID", () => expect(nextPatientId(PATIENTS)).toBe("P-1004"));

  it("new patients with Known Diabetes are assessed with a diabetic HbA1c", () => {
    expect(vitalsFromConditions({ diabetes: true, hypertension: false }).hba1c).toBeGreaterThanOrEqual(6.5);
  });

  it("new patients without Known Hypertension are assessed with normal blood pressure", () => {
    expect(vitalsFromConditions({ diabetes: true, hypertension: false }).systolic).toBeLessThan(120);
  });

  it("a new scan replaces the Current Evaluation point instead of adding a fourth", () => {
    const john = getPatient("P-1001");
    const next = applyResult(john, { ...john.result!, id: "x", dr: 50 });
    expect(next.history.map((h) => h.dr)).toEqual([38, 61, 50]);
  });
});
