import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BrandLockup } from "./BrandLockup";

describe("BrandLockup", () => {
  it("renders the wordmark and Admin badge with a decorative mark", () => {
    const { container } = render(<BrandLockup />);

    expect(screen.getByText("examflex")).toBeInTheDocument();
    expect(screen.getByText("Admin")).toBeInTheDocument();
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });
});
