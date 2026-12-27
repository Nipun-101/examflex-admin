import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Home from "./page";

describe("Home", () => {
  it("renders the brand, headline, and sign-in link", () => {
    render(<Home />);

    const header = screen.getByRole("banner");
    expect(within(header).getByText("examflex")).toBeInTheDocument();
    expect(within(header).getByText("Admin")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Staff console for the question bank and papers.",
      })
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Manage catalog, uploads, and mock tests from one place/
      )
    ).toBeInTheDocument();

    const signIn = screen.getByRole("link", { name: /sign in to admin/i });
    expect(signIn).toHaveAttribute("href", "/login");
  });

  it("lists what is inside the console as non-interactive tiles", () => {
    render(<Home />);

    const list = screen.getByRole("list", { name: "Inside the console" });
    expect(
      within(list)
        .getAllByRole("listitem")
        .map((item) => item.textContent)
    ).toEqual([
      "Question bank",
      "Mock tests",
      "Uploads",
      "Learners",
      "Accounting",
      "Commerce health",
    ]);
    expect(within(list).queryByRole("link")).not.toBeInTheDocument();
  });
});
