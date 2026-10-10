import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import PollCarousel from "./PollCarousel";

const polls = [
  { id: 1, question: "¿Primera encuesta?", options: ["A", "B"] },
  { id: 2, question: "¿Segunda encuesta?", options: ["C", "D"] },
];

describe("PollCarousel", () => {
  it("muestra una encuesta a la vez y permite navegar", () => {
    const onVote = vi.fn();
    render(<PollCarousel polls={polls} votes={{}} onVote={onVote} />);

    expect(screen.getByText("¿Primera encuesta?")).toBeTruthy();
    expect(screen.queryByText("¿Segunda encuesta?")).toBeNull();

    fireEvent.click(screen.getByLabelText("Encuesta siguiente"));
    expect(screen.getByText("¿Segunda encuesta?")).toBeTruthy();
    expect(screen.queryByText("¿Primera encuesta?")).toBeNull();

    fireEvent.click(screen.getByText("C"));
    expect(onVote).toHaveBeenCalledWith(2, 0);
  });

  it("con una sola encuesta no muestra controles", () => {
    render(<PollCarousel polls={[polls[0]]} votes={{}} onVote={() => {}} />);
    expect(screen.getByText("¿Primera encuesta?")).toBeTruthy();
    expect(screen.queryByLabelText("Encuesta siguiente")).toBeNull();
  });
});
