import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import SpeechButton from "@/components/site/SpeechButton";
import { useSpeechState } from "./speech";

function Probe() {
  const s = useSpeechState();
  return <div data-testid="estado">{s.status}</div>;
}

describe("estado global de la voz", () => {
  beforeEach(() => {
    const synth = {
      speaking: false,
      paused: false,
      cancel: vi.fn(),
      pause: vi.fn(),
      resume: vi.fn(),
      speak: vi.fn(),
    };
    Object.defineProperty(window, "speechSynthesis", { value: synth, configurable: true });
    window.SpeechSynthesisUtterance = class {
      constructor(text) {
        this.text = text;
      }
    };
  });

  it("expone el estado de reproducción a otros componentes", () => {
    render(
      <>
        <Probe />
        <SpeechButton id="prueba" text="Una curiosidad de Ciria" />
      </>,
    );
    expect(screen.getByTestId("estado")).toHaveTextContent("idle");
    fireEvent.click(screen.getByRole("button", { name: "Escuchar" }));
    expect(screen.getByTestId("estado")).toHaveTextContent("playing");
    expect(screen.getByRole("button", { name: "Pausar lectura" })).toBeInTheDocument();
  });
});
