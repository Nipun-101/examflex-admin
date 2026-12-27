import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { message } from "antd";
import { beforeEach, describe, expect, it, vi } from "vitest";
import BulkUploadFormPage from "./page";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

vi.mock("@/app/services/ezprep-api", async () => {
  const actual = await vi.importActual<typeof import("@/app/services/ezprep-api")>(
    "@/app/services/ezprep-api"
  );
  return {
    ...actual,
    catalogApi: {
      ...actual.catalogApi,
      listSubjects: vi.fn(),
      listAllExams: vi.fn(),
      listAllTags: vi.fn(),
      createTag: vi.fn(),
    },
    ezPrepApiClient: {
      get: vi.fn(),
      post: vi.fn(),
      delete: vi.fn(),
      patch: vi.fn(),
    },
  };
});

import { catalogApi, ezPrepApiClient } from "@/app/services/ezprep-api";
import { EzPrepApiError } from "@/app/services/ezprep-api/types";

const listSubjects = vi.mocked(catalogApi.listSubjects);
const listAllExams = vi.mocked(catalogApi.listAllExams);
const listAllTags = vi.mocked(catalogApi.listAllTags);
const createTag = vi.mocked(catalogApi.createTag);
const apiGet = vi.mocked(ezPrepApiClient.get);
const apiPost = vi.mocked(ezPrepApiClient.post);

function uploadSubmitButton() {
  const button = [...document.querySelectorAll("button")].find(
    (el) => el.textContent?.trim() === "Upload"
  );
  expect(button).toBeTruthy();
  return button as HTMLButtonElement;
}

async function chooseOption(formLabel: string, optionText: string) {
  const label = screen.getByText(formLabel, { selector: "label" });
  const item = label.closest(".ant-form-item");
  fireEvent.mouseDown(item!.querySelector(".ant-select-selector")!);
  const option = await waitFor(() => {
    const match = [...document.querySelectorAll(".ant-select-item-option-content")].find(
      (node) => node.textContent === optionText
    );
    expect(match).toBeTruthy();
    return match!;
  });
  fireEvent.click(option);
}

async function renderReady(extraTopics: { id: string; name: string }[] = []) {
  listSubjects.mockResolvedValue({
    message: "ok",
    data: [
      {
        id: "sub-1",
        name: "Polity",
        topics: [{ id: "top-1", name: "Parliament" }, ...extraTopics],
      },
      { id: "sub-2", name: "History", topics: [] },
    ],
  });
  listAllExams.mockResolvedValue([
    {
      id: "ex-1",
      name: "UPSC",
      isSessionWise: false,
      hasMultiLingualSupport: false,
      trending: false,
      showInApp: false,
      isActive: true,
      category: "c1",
      examGroup: "g1",
    },
  ]);
  listAllTags.mockResolvedValue([
    { id: "tag-1", name: "GK", subject: "sub-1", topic: "top-1" },
  ]);
  apiGet.mockResolvedValue({
    message: "ok",
    data: [
      {
        id: "shared-passage",
        label: "Shared passage (multiple questions)",
        description: "RC",
      },
    ],
  });
  render(<BulkUploadFormPage />);
  expect(await screen.findByText("Click or drag a PDF file to upload")).toBeInTheDocument();
  // EditPageShell keeps the form mounted while lookups load. The submit
  // button's disabled flag clears one render before Ant Design drops its
  // internal loading latch, and a click in that gap is cancelled.
  await waitFor(() => {
    const button = uploadSubmitButton();
    expect(button).not.toBeDisabled();
    expect(button.classList.contains("ant-btn-loading")).toBe(false);
  });
}

describe("BulkUploadFormPage", () => {
  beforeEach(() => {
    listSubjects.mockReset();
    listAllExams.mockReset();
    listAllTags.mockReset();
    createTag.mockReset();
    apiGet.mockReset();
    apiPost.mockReset();
    push.mockReset();
    vi.spyOn(message, "error").mockImplementation(
      (() => undefined) as unknown as typeof message.error
    );
    vi.spyOn(message, "success").mockImplementation(
      (() => undefined) as unknown as typeof message.success
    );
    vi.mocked(message.error).mockClear();
    vi.mocked(message.success).mockClear();
  });

  it("loads form options", async () => {
    await renderReady();
    expect(screen.getByText("Click or drag a PDF file to upload")).toBeInTheDocument();
    expect(listSubjects).toHaveBeenCalled();
    expect(listAllExams).toHaveBeenCalled();
  });

  it("requires a PDF, subject, topic, and exam", async () => {
    await renderReady();
    fireEvent.submit(uploadSubmitButton().form!);

    // Ant Design fades error text in, so it can stay hidden from getByText
    // until the collapse motion finishes. textContent still includes it.
    await waitFor(() => {
      expect(document.body).toHaveTextContent("Please select a subject");
      expect(document.body).toHaveTextContent("Please select a chapter");
      expect(document.body).toHaveTextContent("Please select at least one exam");
      expect(document.body).toHaveTextContent("Please upload a PDF file");
    });
  });

  it("rejects a non-PDF file", async () => {
    await renderReady();
    const file = new File(["hi"], "notes.txt", { type: "text/plain" });
    const input = document.querySelector("input[type=file]") as HTMLInputElement;
    fireEvent.change(input, { target: { files: [file] } });
    await waitFor(() =>
      expect(message.error).toHaveBeenCalledWith("Only PDF files are accepted")
    );
  });

  it("uploads a PDF with selected catalogs", async () => {
    apiPost.mockResolvedValue({ message: "PDF uploaded successfully" });
    await renderReady();

    const file = new File(["%PDF"], "paper.pdf", { type: "application/pdf" });
    const input = document.querySelector("input[type=file]") as HTMLInputElement;
    fireEvent.change(input, { target: { files: [file] } });

    await chooseOption("Subject", "Polity");
    await chooseOption("Chapter", "Parliament");
    await waitFor(() => expect(listAllTags).toHaveBeenCalled());
    await chooseOption("Associated Exams", "UPSC");

    fireEvent.click(uploadSubmitButton());

    await waitFor(() => expect(apiPost).toHaveBeenCalled());
    const [path, body] = apiPost.mock.calls[0];
    expect(path).toBe("/v1/imports/upload-pdf");
    expect(body).toBeInstanceOf(FormData);
    expect((body as FormData).getAll("tagIds")).toEqual([]);
    expect((body as FormData).getAll("promptEnhancers")).toEqual([]);
    expect(message.success).toHaveBeenCalled();
    expect(push).toHaveBeenCalledWith("/admin/bulk-upload");
  });

  it("sends a selected prompt enhancer with the PDF", async () => {
    apiPost.mockResolvedValue({ message: "PDF uploaded successfully" });
    await renderReady();

    const file = new File(["%PDF"], "paper.pdf", { type: "application/pdf" });
    fireEvent.change(document.querySelector("input[type=file]") as HTMLInputElement, {
      target: { files: [file] },
    });
    await chooseOption("Subject", "Polity");
    await chooseOption("Chapter", "Parliament");
    await waitFor(() => expect(listAllTags).toHaveBeenCalled());
    await chooseOption("Associated Exams", "UPSC");
    await chooseOption("Prompt Enhancers", "Shared passage (multiple questions)");
    fireEvent.click(uploadSubmitButton());

    await waitFor(() => expect(apiPost).toHaveBeenCalled());
    const body = apiPost.mock.calls[0][1] as FormData;
    expect(body.getAll("promptEnhancers")).toEqual(["shared-passage"]);
  });

  it("sends selected tags with the PDF", async () => {
    apiPost.mockResolvedValue({ message: "PDF uploaded successfully" });
    await renderReady();

    const file = new File(["%PDF"], "paper.pdf", { type: "application/pdf" });
    fireEvent.change(document.querySelector("input[type=file]") as HTMLInputElement, {
      target: { files: [file] },
    });
    await chooseOption("Subject", "Polity");
    await chooseOption("Chapter", "Parliament");
    await waitFor(() => expect(listAllTags).toHaveBeenCalled());
    await chooseOption("Tags (optional)", "GK");
    await chooseOption("Associated Exams", "UPSC");
    fireEvent.click(uploadSubmitButton());

    await waitFor(() => expect(apiPost).toHaveBeenCalled());
    const body = apiPost.mock.calls[0][1] as FormData;
    expect(body.getAll("tagIds")).toEqual(["tag-1"]);
    expect(body.getAll("examIds")).toEqual(["ex-1"]);
  });

  it("surfaces lookup and upload errors", async () => {
    listSubjects.mockRejectedValue(new Error("nope"));
    listAllExams.mockRejectedValue(new Error("nope"));
    render(<BulkUploadFormPage />);
    await waitFor(() =>
      expect(message.error).toHaveBeenCalledWith("Failed to load form options")
    );
  });

  it("surfaces API upload errors", async () => {
    apiPost.mockRejectedValue(new EzPrepApiError("too large", 400, "/upload", null));
    await renderReady();

    const file = new File(["%PDF"], "paper.pdf", { type: "application/pdf" });
    fireEvent.change(document.querySelector("input[type=file]") as HTMLInputElement, {
      target: { files: [file] },
    });
    await chooseOption("Subject", "Polity");
    await chooseOption("Chapter", "Parliament");
    await chooseOption("Associated Exams", "UPSC");
    fireEvent.click(uploadSubmitButton());

    await waitFor(() => expect(message.error).toHaveBeenCalledWith("too large"));
  });

  it("cancels back to the list", async () => {
    await renderReady();
    fireEvent.click(screen.getByRole("button", { name: /cancel/i }));
    expect(push).toHaveBeenCalledWith("/admin/bulk-upload");
  });

  function tagsField() {
    return screen
      .getByText("Tags (optional)", { selector: "label" })
      .closest(".ant-form-item") as HTMLElement;
  }

  function selectedTags() {
    return [...tagsField().querySelectorAll(".ant-select-selection-item")].map(
      (node) => node.textContent
    );
  }

  async function openCreateTag() {
    await chooseOption("Tags (optional)", " Create New");
    return await screen.findByRole("dialog");
  }

  async function chooseChapter() {
    await chooseOption("Subject", "Polity");
    await chooseOption("Chapter", "Parliament");
    await waitFor(() => expect(listAllTags).toHaveBeenCalled());
  }

  function typeName(dialog: HTMLElement, value: string) {
    fireEvent.change(within(dialog).getByLabelText("Tag Name"), {
      target: { value },
    });
  }

  it("creates a tag for the chosen subject and chapter and selects it", async () => {
    createTag.mockResolvedValue({
      message: "ok",
      data: { id: "tag-2", name: "Budget", subject: "sub-1", topic: "top-1" },
    });
    apiPost.mockResolvedValue({ message: "PDF uploaded successfully" });
    await renderReady();
    fireEvent.change(document.querySelector("input[type=file]") as HTMLInputElement, {
      target: { files: [new File(["%PDF"], "paper.pdf", { type: "application/pdf" })] },
    });
    await chooseChapter();
    await chooseOption("Associated Exams", "UPSC");
    await chooseOption("Tags (optional)", "GK");
    const dialog = await openCreateTag();

    // Subject and chapter are shown as text, not as fields.
    expect(within(dialog).getByText("Polity")).toBeInTheDocument();
    expect(within(dialog).getByText("Parliament")).toBeInTheDocument();
    expect(within(dialog).queryByRole("combobox")).not.toBeInTheDocument();

    typeName(dialog, "  Budget ");
    fireEvent.change(within(dialog).getByLabelText("Description"), {
      target: { value: "Money bills" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Create Tag" }));

    await waitFor(() => expect(selectedTags()).toEqual(["GK", "Budget"]));
    expect(createTag).toHaveBeenCalledWith({
      name: "Budget",
      description: "Money bills",
      subject: "sub-1",
      topic: "top-1",
    });
    expect(message.success).toHaveBeenCalledWith("Tag created successfully");
    expect(apiPost).not.toHaveBeenCalled();

    fireEvent.click(uploadSubmitButton());
    await waitFor(() => expect(apiPost).toHaveBeenCalled());
    const body = apiPost.mock.calls[0][1] as FormData;
    expect(body.getAll("tagIds")).toEqual(["tag-1", "tag-2"]);
  });

  it("offers Create New when there are no tags or nothing matches", async () => {
    await renderReady();
    listAllTags.mockResolvedValue([]);
    await chooseChapter();
    fireEvent.mouseDown(tagsField().querySelector(".ant-select-selector")!);
    fireEvent.change(tagsField().querySelector("input")!, {
      target: { value: "zzz" },
    });

    await waitFor(() =>
      expect(
        [...document.querySelectorAll(".ant-select-item-option-content")].map(
          (node) => node.textContent
        )
      ).toContain(" Create New")
    );
  });

  it("does not call the API without a tag name", async () => {
    await renderReady();
    await chooseChapter();
    const dialog = await openCreateTag();
    typeName(dialog, "   ");
    fireEvent.click(within(dialog).getByRole("button", { name: "Create Tag" }));

    await waitFor(() =>
      expect(dialog).toHaveTextContent("Please enter tag name")
    );
    expect(createTag).not.toHaveBeenCalled();
  });

  it("keeps the popup open when creating fails", async () => {
    createTag.mockRejectedValue(
      new EzPrepApiError("Tag already exists", 409, "/v1/tags", null)
    );
    await renderReady();
    await chooseChapter();
    const dialog = await openCreateTag();
    typeName(dialog, "GK");
    fireEvent.click(within(dialog).getByRole("button", { name: "Create Tag" }));

    await waitFor(() =>
      expect(message.error).toHaveBeenCalledWith("Tag already exists")
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(within(dialog).getByLabelText("Tag Name")).toHaveValue("GK");
    expect(selectedTags()).toEqual([]);
  });

  it("starts empty again after cancelling", async () => {
    await renderReady();
    await chooseChapter();
    const dialog = await openCreateTag();
    typeName(dialog, "Draft");
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await chooseOption("Tags (optional)", " Create New");

    await waitFor(() =>
      expect(
        within(screen.getByRole("dialog")).getByLabelText("Tag Name")
      ).toHaveValue("")
    );
    expect(createTag).not.toHaveBeenCalled();
    expect(selectedTags()).toEqual([]);
  });

  it.each(["succeeds", "fails"])(
    "ignores a slow tag request for the previous chapter that %s late",
    async (outcome) => {
      await renderReady([{ id: "top-2", name: "Judiciary" }]);
      let finishStale: () => void = () => {};
      listAllTags.mockImplementationOnce(
        () =>
          new Promise((resolve, reject) => {
            finishStale = () =>
              outcome === "succeeds"
                ? resolve([
                    { id: "old", name: "Stale", subject: "sub-1", topic: "top-1" },
                  ])
                : reject(new Error("late"));
          })
      );
      listAllTags.mockResolvedValue([
        { id: "new", name: "Courts", subject: "sub-1", topic: "top-2" },
      ]);

      await chooseOption("Subject", "Polity");
      await chooseOption("Chapter", "Parliament");
      await chooseOption("Chapter", "Judiciary");
      await act(async () => finishStale());
      fireEvent.mouseDown(tagsField().querySelector(".ant-select-selector")!);

      await waitFor(() =>
        expect(
          [...document.querySelectorAll(".ant-select-item-option-content")].map(
            (node) => node.textContent
          )
        ).toContain("Courts")
      );
      expect(screen.queryByText("Stale")).not.toBeInTheDocument();
      expect(message.error).not.toHaveBeenCalled();
    }
  );

  it("stops the tag spinner when the subject changes mid-request", async () => {
    await renderReady();
    listAllTags.mockImplementation(() => new Promise(() => {}));

    await chooseOption("Subject", "Polity");
    await chooseOption("Chapter", "Parliament");
    await waitFor(() =>
      expect(tagsField().querySelector(".ant-select-loading")).toBeTruthy()
    );
    const subjectSelect = screen
      .getByText("Subject", { selector: "label" })
      .closest(".ant-form-item")!;
    fireEvent.mouseDown(subjectSelect.querySelector(".ant-select-selector")!);
    fireEvent.click(
      await screen.findByText("History", {
        selector: ".ant-select-item-option-content",
      })
    );

    await waitFor(() =>
      expect(tagsField().querySelector(".ant-select-loading")).toBeNull()
    );
  });
});
