import { describe, expect, it } from "vitest";
import { REFRANES, refranDelDia } from "./refranes";

describe("refranes", () => {
  it("hay un banco amplio y sin repetidos", () => {
    expect(REFRANES.length).toBeGreaterThanOrEqual(25);
    expect(new Set(REFRANES).size).toBe(REFRANES.length);
  });

  it("cambia de refrán cada día", () => {
    const a = refranDelDia(new Date(2026, 0, 1));
    const b = refranDelDia(new Date(2026, 0, 2));
    expect(a).toBeGreaterThanOrEqual(0);
    expect(a).toBeLessThan(REFRANES.length);
    expect(a).not.toBe(b);
  });
});
