import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PaperStatusTag } from "./PaperStatusTag";

describe("PaperStatusTag", () => {
  it.each([
    [{ isActive: true }, "Active"],
    [{ isActive: false }, "Inactive"],
    [{ isActive: true, isArchived: true }, "Archived"],
  ])("labels %o", (props, label) => {
    render(<PaperStatusTag {...props} />);
    expect(screen.getByText(label)).toBeInTheDocument();
  });
});
