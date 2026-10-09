import React from "react";
import { describe, expect, it, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import WeatherWidget from "@/components/site/WeatherWidget";

afterEach(() => vi.restoreAllMocks());

describe("WeatherWidget", () => {
  it("muestra la temperatura actual de Open-Meteo", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve({
          json: () =>
            Promise.resolve({
              current: {
                temperature_2m: 21.4,
                apparent_temperature: 20.1,
                weather_code: 0,
                wind_speed_10m: 8.2,
              },
            }),
        }),
      ),
    );
    render(<WeatherWidget />);
    expect(await screen.findByText("21")).toBeInTheDocument();
    expect(screen.getByText(/Despejado/)).toBeInTheDocument();
  });

  it("no rompe si la API falla", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("offline"))));
    render(<WeatherWidget />);
    expect(screen.getAllByText("--").length).toBeGreaterThan(0);
  });
});
