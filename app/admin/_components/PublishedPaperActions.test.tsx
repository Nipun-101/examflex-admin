import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { message } from "antd";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { publishedPapersApi } from "@/app/services/ezprep-api";
import {
  HAS_ATTEMPTS_HINT,
  PublishedPaperActions,
  type PublishedPaper,
} from "./PublishedPaperActions";

const { confirm } = vi.hoisted(() => ({ confirm: vi.fn() }));

vi.mock("@/components/ConfirmModal", () => ({ showConfirmModal: confirm }));

vi.mock("@/app/services/ezprep-api", () => ({
  formatEzPrepError: (_error: unknown, fallback: string) => fallback,
  publishedPapersApi: {
    archive: vi.fn(),
    unarchive: vi.fn(),
    rename: vi.fn(),
    remove: vi.fn(),
  },
}));

const api = vi.mocked(publishedPapersApi);
const onView = vi.fn();
const onChanged = vi.fn();
const onDeleted = vi.fn();
const paper: PublishedPaper = {
  id: "p1",
  title: "Optics",
  hasAttempts: false,
};

const show = (overrides: Partial<PublishedPaper> = {}) =>
  render(
    <PublishedPaperActions
      paper={{ ...paper, ...overrides }}
      onView={onView}
      onChanged={onChanged}
      onDeleted={onDeleted}
    />
  );

const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));

const accept = () => confirm.mock.calls[0][0].onConfirm();

beforeEach(() => {
  vi.clearAllMocks();
  for (const request of Object.values(api)) {
    request.mockResolvedValue({ message: "" });
  }
  vi.spyOn(message, "success").mockImplementation(
    (() => undefined) as unknown as typeof message.success
  );
  vi.spyOn(message, "error").mockImplementation(
    (() => undefined) as unknown as typeof message.error
  );
});

describe("PublishedPaperActions", () => {
  it("opens the test", () => {
    show();
    click("View");
    expect(onView).toHaveBeenCalledTimes(1);
  });

  it.each(["View", "Edit title", "Archive", "Delete"])(
    "shows an icon with a tooltip for %s",
    async (name) => {
      show();
      const button = screen.getByRole("button", { name });
      expect(button).toHaveTextContent("");
      fireEvent.mouseEnter(button);

      expect(await screen.findByRole("tooltip")).toHaveTextContent(name);
    }
  );

  it("archives after confirmation", async () => {
    show();
    click("Archive");
    expect(api.archive).not.toHaveBeenCalled();
    accept();

    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    expect(api.archive).toHaveBeenCalledWith("p1");
    expect(message.success).toHaveBeenCalledWith("Test archived");
  });

  it("unarchives an archived test", async () => {
    show({ isArchived: true, title: null });
    click("Unarchive");
    expect(confirm.mock.calls[0][0].content).toContain("Untitled test");
    accept();

    await waitFor(() => expect(api.unarchive).toHaveBeenCalledWith("p1"));
  });

  it("deletes a test with no attempts", async () => {
    show();
    click("Delete");
    accept();

    await waitFor(() => expect(onDeleted).toHaveBeenCalled());
    expect(api.remove).toHaveBeenCalledWith("p1");
  });

  it("disables Delete and explains why when there are attempts", async () => {
    show({ hasAttempts: true });
    expect(screen.getByRole("button", { name: "Delete" })).toBeDisabled();
    fireEvent.focus(
      screen.getByLabelText(`Delete. ${HAS_ATTEMPTS_HINT}`)
    );

    expect(await screen.findByRole("tooltip")).toHaveTextContent(
      HAS_ATTEMPTS_HINT
    );
  });

  it("keeps Delete disabled, without a hint, when attempts are unknown", () => {
    show({ hasAttempts: undefined });
    expect(screen.getByRole("button", { name: "Delete" })).toBeDisabled();
    expect(
      screen.queryByLabelText(`Delete. ${HAS_ATTEMPTS_HINT}`)
    ).not.toBeInTheDocument();
  });

  it.each([
    ["Archive", "archive", "Failed to archive test"],
    ["Delete", "remove", "Failed to delete test"],
  ] as const)("reports a failed %s", async (button, method, text) => {
    api[method].mockRejectedValue(new Error("no"));
    show();
    click(button);
    accept();

    await waitFor(() => expect(message.error).toHaveBeenCalledWith(text));
    expect(onChanged).not.toHaveBeenCalled();
    expect(onDeleted).not.toHaveBeenCalled();
  });

  it("reports a failed unarchive", async () => {
    api.unarchive.mockRejectedValue(new Error("no"));
    show({ isArchived: true });
    click("Unarchive");
    accept();

    await waitFor(() =>
      expect(message.error).toHaveBeenCalledWith("Failed to unarchive test")
    );
  });

  it("saves a trimmed title", async () => {
    show();
    click("Edit title");
    const input = screen.getByRole("textbox", { name: "Test title" });
    expect(input).toHaveValue("Optics");
    fireEvent.change(input, { target: { value: "  Waves  " } });
    click("Save");

    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    expect(api.rename).toHaveBeenCalledWith("p1", "Waves");
  });

  it("will not save a blank title", () => {
    show({ title: null });
    click("Edit title");
    const input = screen.getByRole("textbox", { name: "Test title" });
    fireEvent.change(input, { target: { value: "   " } });
    fireEvent.keyDown(input, { key: "Enter", code: "Enter", keyCode: 13 });

    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    expect(api.rename).not.toHaveBeenCalled();
  });

  it("keeps the editor open when saving fails", async () => {
    api.rename.mockRejectedValue(new Error("no"));
    show();
    click("Edit title");
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Test title" }), {
      key: "Enter",
      code: "Enter",
      keyCode: 13,
    });

    await waitFor(() =>
      expect(message.error).toHaveBeenCalledWith("Failed to update title")
    );
    expect(
      screen.getByRole("textbox", { name: "Test title" })
    ).toBeInTheDocument();
    expect(onChanged).not.toHaveBeenCalled();
  });
});
