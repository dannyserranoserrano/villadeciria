import { describe, expect, it } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import Collapsible from "./Collapsible";

describe("Collapsible", () => {
  it("empieza retraído y se despliega al pulsar la cabecera", () => {
    render(<Collapsible title="Datos personales">contenido secreto</Collapsible>);

    const btn = screen.getByRole("button", { name: /Datos personales/ });
    expect(btn).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("contenido secreto")).toBeNull();

    fireEvent.click(btn);
    expect(btn).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("contenido secreto")).toBeTruthy();

    fireEvent.click(btn);
    expect(btn).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("contenido secreto")).toBeNull();
  });
});
