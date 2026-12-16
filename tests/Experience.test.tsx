import { act, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/webgl/CinematicCanvas", () => ({
  default: function MockCanvas() {
    return <div data-testid="mock-webgl-stage" />;
  },
}));

vi.mock("@/lib/useLenis", () => ({
  useLenis: () => ({ current: null }),
}));

import Experience from "../components/Experience";

describe("Experience cinematic shell", () => {
  it("renders restored story statements, clean end frame, and DOM audio", async () => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockRejectedValueOnce(new Error("autoplay blocked"));

    let container!: HTMLElement;
    await act(async () => {
      const res = render(<Experience />);
      container = res.container;
    });

    expect(container.querySelector("header")).not.toBeInTheDocument();
    expect(container.querySelector("button")).not.toBeInTheDocument();
    expect(container.querySelector("audio")).toBeInTheDocument();
    expect(screen.queryByText(/VOID SEQUENCE/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/SCROLL THROUGH THE VOID/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Click anywhere for sound/i)).toBeInTheDocument();
    expect(screen.getByText("WORLDS ARE")).toBeInTheDocument();
    expect(screen.getByText("EMERALD VOID")).toBeInTheDocument();
    expect(screen.getByText("SAVE THE UNIVERSE")).toBeInTheDocument();
    expect(screen.getByText("DOOM IS COMING")).toBeInTheDocument();
    expect(screen.getByText("THE END BEGINS")).toBeInTheDocument();
  });
});
