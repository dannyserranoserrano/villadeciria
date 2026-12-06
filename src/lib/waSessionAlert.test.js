import { describe, expect, it } from "vitest";
import { evaluateWaSession } from "../../media-service/wa-session-alert.mjs";

const H = 3600000;
const now = 1_800_000_000_000;

describe("avisos de la sesión de OpenWA", () => {
  it("no avisa si ya está conectada", () => {
    const { next, action } = evaluateWaSession({}, { status: "READY", now });
    expect(action).toBeNull();
    expect(next.ok).toBe(true);
  });

  it("avisa en cuanto se desconecta", () => {
    const { next, action } = evaluateWaSession({ ok: true, status: "READY" }, { status: "QR_REQUIRED", now });
    expect(action).toBe("down");
    expect(next.ok).toBe(false);
    expect(next.lastAlert).toBe(now);
  });

  it("no repite el aviso a los pocos minutos", () => {
    const prev = { ok: false, status: "QR_REQUIRED", lastAlert: now };
    const { action } = evaluateWaSession(prev, { status: "QR_REQUIRED", now: now + 10 * 60000 });
    expect(action).toBeNull();
  });

  it("recuerda cada 12 horas mientras siga desconectada", () => {
    const prev = { ok: false, status: "QR_REQUIRED", lastAlert: now };
    const { action } = evaluateWaSession(prev, { status: "QR_REQUIRED", now: now + 12 * H });
    expect(action).toBe("down");
  });

  it("avisa si cambia el motivo de la desconexión", () => {
    const prev = { ok: false, status: "QR_REQUIRED", lastAlert: now };
    const { action } = evaluateWaSession(prev, { status: "DISCONNECTED", now: now + 60000 });
    expect(action).toBe("down");
  });

  it("avisa cuando vuelve a conectarse", () => {
    const prev = { ok: false, status: "DISCONNECTED", lastAlert: now };
    const { next, action } = evaluateWaSession(prev, { status: "READY", now: now + 60000 });
    expect(action).toBe("up");
    expect(next.ok).toBe(true);
  });
});
