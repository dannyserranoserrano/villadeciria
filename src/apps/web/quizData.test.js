import { describe, expect, it } from "vitest";
import { QUIZ_BANK } from "./quizData";

describe("QUIZ_BANK", () => {
  it("cada pregunta tiene 4 opciones únicas y la respuesta entre ellas", () => {
    for (const q of QUIZ_BANK) {
      expect(q.question.length).toBeGreaterThan(0);
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.options).toContain(q.answer);
    }
  });

  it("no hay preguntas repetidas", () => {
    const preguntas = QUIZ_BANK.map((q) => q.question);
    expect(new Set(preguntas).size).toBe(preguntas.length);
  });
});
