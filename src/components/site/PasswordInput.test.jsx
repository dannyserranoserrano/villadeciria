import { describe, expect, it } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import PasswordInput from "./PasswordInput";

describe("PasswordInput", () => {
  it("muestra la contraseña al mantener pulsado y la oculta al soltar", () => {
    render(<PasswordInput id="p" name="p" defaultValue="secreta" />);
    const input = screen.getByDisplayValue("secreta");
    const btn = screen.getByRole("button", { name: /ver la contraseña/i });

    expect(input).toHaveAttribute("type", "password");
    fireEvent.mouseDown(btn);
    expect(input).toHaveAttribute("type", "text");
    fireEvent.mouseUp(btn);
    expect(input).toHaveAttribute("type", "password");
  });
});
