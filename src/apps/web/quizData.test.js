import { describe, expect, it } from "vitest";
import { QUIZ_BANK } from "./quizData";

const LEVELS = ["facil", "medio", "dificil"];

describe("banco de preguntas del quiz", () => {
  it("cada pregunta tiene un nivel válido y una sola respuesta correcta entre cuatro opciones", () => {
    for (const q of QUIZ_BANK) {
      expect(LEVELS).toContain(q.level);
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.options).toContain(q.answer);
    }
  });

  it("hay al menos seis preguntas por nivel", () => {
    for (const level of LEVELS) {
      expect(QUIZ_BANK.filter((q) => q.level === level).length).toBeGreaterThanOrEqual(6);
    }
  });

  it("no repite la misma pregunta", () => {
    const questions = QUIZ_BANK.map((q) => q.question);
    expect(new Set(questions).size).toBe(questions.length);
  });
});
