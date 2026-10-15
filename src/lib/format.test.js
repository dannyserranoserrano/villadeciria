import { describe, expect, it } from "vitest";
import { formatDate, formatPrice } from "@/lib/format";

describe("formatPrice", () => {
  it("devuelve 'Gratis' si el precio es 0", () => {
    expect(formatPrice(0)).toBe("Gratis");
  });

  it("devuelve 'Sin definir' si el precio no se ha indicado", () => {
    expect(formatPrice(null)).toBe("Sin definir");
    expect(formatPrice(undefined)).toBe("Sin definir");
    expect(formatPrice("")).toBe("Sin definir");
  });

  it("formatea un precio en euros (formato español)", () => {
    expect(formatPrice(12.5)).toContain("12,50");
    expect(formatPrice(12.5)).toContain("€");
  });
});

describe("formatDate", () => {
  it("devuelve 'Sin fecha' si no hay valor", () => {
    expect(formatDate(null)).toBe("Sin fecha");
    expect(formatDate("")).toBe("Sin fecha");
  });

  it("formatea una fecha ISO", () => {
    const out = formatDate("2025-08-15T18:30:00.000Z");
    expect(out).toMatch(/2025/);
    expect(out.length).toBeGreaterThan(6);
  });
});
