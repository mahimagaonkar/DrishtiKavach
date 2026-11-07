import { describe, expect, it } from "vitest";

import { classifyRisk, getPatient, simulateDiagnostics } from "@/lib/retina-data";

describe("patient presets", () => {
  it("John Doe (progressed) loads high risk with DR 84 / Glaucoma 12 / AMD 5", () => {
    const r = getPatient("P-1001").result;
    expect([r.risk, r.dr, r.glaucoma, r.amd]).toEqual(["high", 84, 12, 5]);
  });

  it("John Doe history trends upward", () => {
    const dr = getPatient("P-1001").history.map((h) => h.dr);
    expect(dr).toEqual([...dr].sort((a, b) => a - b));
    expect(new Set(dr).size).toBe(3);
  });

  it("Jane Smith (stable) loads low risk with DR 8 / Glaucoma 4 / AMD 3", () => {
    const r = getPatient("P-1002").result;
    expect([r.risk, r.dr, r.glaucoma, r.amd]).toEqual(["low", 8, 4, 3]);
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
