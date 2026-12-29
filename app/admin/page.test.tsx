import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { message } from "antd";
import { beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import type { AdminDashboardSummary } from "@/app/services/ezprep-api";
import AdminDashboardPage from "./page";

vi.mock("@/app/services/ezprep-api", async () => {
  const actual = await vi.importActual<typeof import("@/app/services/ezprep-api")>(
    "@/app/services/ezprep-api"
  );
  return {
    ...actual,
    adminDashboardApi: {
      getSummary: vi.fn(),
      getUsers: vi.fn(),
      getQuestions: vi.fn(),
      getFailedQuestions: vi.fn(),
      getMockTests: vi.fn(),
      getFullMockTests: vi.fn(),
      getSprintTests: vi.fn(),
      getAttempts: vi.fn(),
      getExams: vi.fn(),
      getSubjects: vi.fn(),
      getTopics: vi.fn(),
      getTags: vi.fn(),
      getEquations: vi.fn(),
      getCounseling: vi.fn(),
    },
  };
});

import { adminDashboardApi } from "@/app/services/ezprep-api";

const getSummary = vi.mocked(adminDashboardApi.getSummary);
const getUsers = vi.mocked(adminDashboardApi.getUsers);
const getQuestions = vi.mocked(adminDashboardApi.getQuestions);
const getFailedQuestions = vi.mocked(adminDashboardApi.getFailedQuestions);
const getMockTests = vi.mocked(adminDashboardApi.getMockTests);
const getFullMockTests = vi.mocked(adminDashboardApi.getFullMockTests);
const getSprintTests = vi.mocked(adminDashboardApi.getSprintTests);
const getAttempts = vi.mocked(adminDashboardApi.getAttempts);
const getExams = vi.mocked(adminDashboardApi.getExams);
const getSubjects = vi.mocked(adminDashboardApi.getSubjects);
const getTopics = vi.mocked(adminDashboardApi.getTopics);
const getTags = vi.mocked(adminDashboardApi.getTags);
const getEquations = vi.mocked(adminDashboardApi.getEquations);
const getCounseling = vi.mocked(adminDashboardApi.getCounseling);

const summary: AdminDashboardSummary = {
  activeLearners: 12,
  activeQuestions: 100,
  failedQuestions: 3,
  mockTests: 5,
  fullMockTests: 2,
  sprintTests: 4,
  attempts: 40,
  exams: 8,
  subjects: 6,
  topics: 20,
  tags: 15,
  activeEquations: 33,
  activeCounselingRequests: 7,
};

async function renderLoadedDashboard() {
  getSummary.mockResolvedValue({ message: "ok", data: summary });
  render(<AdminDashboardPage />);
  expect(await screen.findByText("Dashboard")).toBeInTheDocument();
}

async function openCard(label: string) {
  const button = screen.getAllByRole("button").find((node) =>
    [...node.querySelectorAll("p")].some((p) => p.textContent === label)
  );
  expect(button).toBeTruthy();
  fireEvent.click(button!);
}

describe("AdminDashboardPage", () => {
  beforeEach(() => {
    getSummary.mockReset();
    getUsers.mockReset();
    getQuestions.mockReset();
    getFailedQuestions.mockReset();
    getMockTests.mockReset();
    getFullMockTests.mockReset();
    getSprintTests.mockReset();
    getAttempts.mockReset();
    getExams.mockReset();
    getSubjects.mockReset();
    getTopics.mockReset();
    getTags.mockReset();
    getEquations.mockReset();
    getCounseling.mockReset();
    vi.spyOn(message, "error").mockImplementation(
      (() => undefined) as unknown as typeof message.error
    );
    vi.mocked(message.error).mockClear();
  });

  it("shows a loader until the summary arrives", () => {
    getSummary.mockReturnValue(new Promise(() => {}));
    const { container } = render(<AdminDashboardPage />);
    expect(container.querySelector(".ant-spin")).toBeInTheDocument();
    expect(screen.queryByText("Dashboard")).not.toBeInTheDocument();
  });

  it("renders summary cards with counts", async () => {
    await renderLoadedDashboard();

    expect(screen.getByText("Active learners")).toBeInTheDocument();
    expect(screen.getByText("12")).toBeInTheDocument();
    expect(screen.getByText("Active questions")).toBeInTheDocument();
    expect(screen.getByText("100")).toBeInTheDocument();
    expect(screen.getByText("Failed questions")).toBeInTheDocument();
    expect(screen.getByText("Mock tests")).toBeInTheDocument();
    expect(screen.getByText("Full mock tests")).toBeInTheDocument();
    expect(screen.getByText("Attempts")).toBeInTheDocument();
    expect(screen.getByText("Catalog")).toBeInTheDocument();
    expect(screen.getByText("Exams")).toBeInTheDocument();
    expect(screen.getByText("Subjects")).toBeInTheDocument();
    expect(screen.getByText("Chapters")).toBeInTheDocument();
    expect(screen.getByText("Tags")).toBeInTheDocument();
  });

  it("opens a users modal with learner counts", async () => {
    getUsers.mockResolvedValue({
      message: "ok",
      data: {
        totalLearners: 20,
        activeLearners: 12,
        inactiveLearners: 8,
        newLast7Days: 2,
        newLast30Days: 5,
      },
    });

    await renderLoadedDashboard();
    await openCard("Active learners");

    expect(await screen.findByText("Total learners")).toBeInTheDocument();
    expect(screen.queryByText("By plan")).not.toBeInTheDocument();
    expect(getUsers).toHaveBeenCalledTimes(1);
  });

  it("reuses cached detail data on a second click", async () => {
    getUsers.mockResolvedValue({
      message: "ok",
      data: {
        totalLearners: 20,
        activeLearners: 12,
        inactiveLearners: 8,
        newLast7Days: 2,
        newLast30Days: 5,
      },
    });

    await renderLoadedDashboard();
    await openCard("Active learners");
    expect(await screen.findByText("Total learners")).toBeInTheDocument();

    fireEvent.click(document.querySelector(".ant-modal-close")!);
    await openCard("Active learners");

    expect(await screen.findByText("Total learners")).toBeInTheDocument();
    expect(getUsers).toHaveBeenCalledTimes(1);
  });

  it("opens questions detail with difficulty and topic tables", async () => {
    getQuestions.mockResolvedValue({
      message: "ok",
      data: {
        totalActive: 100,
        byDifficulty: [{ difficulty: "easy", count: 40 }],
        bySubjectAndTopic: [
          {
            subjectId: "s1",
            subjectName: "History",
            topicId: "t1",
            topicName: "Ancient",
            count: 9,
          },
        ],
      },
    });

    await renderLoadedDashboard();
    await openCard("Active questions");

    expect(await screen.findByText("easy")).toBeInTheDocument();
    expect(screen.getByText("History")).toBeInTheDocument();
    expect(screen.getByText("Ancient")).toBeInTheDocument();
  });

  it("opens failed-questions, mock-tests, and full-mock-tests details", async () => {
    getFailedQuestions.mockResolvedValue({
      message: "ok",
      data: {
        total: 3,
        byStage: [{ name: "validation", count: 2 }],
        bySubject: [{ id: "s1", name: "Civics", count: 1 }],
      },
    });
    getMockTests.mockResolvedValue({
      message: "ok",
      data: { total: 5, byExam: [{ id: "e1", name: "UPSC", count: 5 }] },
    });
    getFullMockTests.mockResolvedValue({
      message: "ok",
      data: {
        totalPublished: 2,
        byExam: [{ name: "SSC", count: 2 }],
        draftsByStatus: [{ name: "REVIEW", count: 1 }],
      },
    });
    getSprintTests.mockResolvedValue({
      message: "ok",
      data: {
        totalPublished: 4,
        byExam: [{ name: "CGL", count: 4 }],
        draftsByStatus: [{ name: "REVIEW", count: 2 }],
      },
    });

    await renderLoadedDashboard();

    await openCard("Failed questions");
    expect(await screen.findByText("validation")).toBeInTheDocument();
    expect(screen.getByText("Civics")).toBeInTheDocument();
    fireEvent.click(document.querySelector(".ant-modal-close")!);

    await openCard("Mock tests");
    expect(await screen.findByText("UPSC")).toBeInTheDocument();
    fireEvent.click(document.querySelector(".ant-modal-close")!);

    await openCard("Full mock tests");
    expect(await screen.findByText("Drafts by status")).toBeInTheDocument();
    expect(screen.getByText("REVIEW")).toBeInTheDocument();
    expect(screen.getByText("SSC")).toBeInTheDocument();
    fireEvent.click(document.querySelector(".ant-modal-close")!);

    await openCard("Sprint tests");
    expect(await screen.findByText("CGL")).toBeInTheDocument();
    expect(screen.getByText("Drafts by status")).toBeInTheDocument();
  });

  it("opens attempts, exams, subjects, topics, and tags details", async () => {
    getAttempts.mockResolvedValue({
      message: "ok",
      data: {
        total: 40,
        submitted: 30,
        expired: 5,
        inProgress: 5,
        uniqueUsers: 10,
        timeConsumedSeconds: 100,
        timeConsumedLabel: "1h",
        byExam: [
          {
            examId: "e1",
            examName: "NEET",
            attempts: 12,
            uniqueUsers: 8,
            submitted: 10,
            expired: 1,
            inProgress: 1,
            timeConsumedSeconds: 50,
            timeConsumedLabel: "30m",
            allottedMinutes: 180,
          },
        ],
      },
    });
    getExams.mockResolvedValue({
      message: "ok",
      data: {
        totalActive: 8,
        totalInactive: 1,
        byCategory: [{ name: "Civil service", count: 4 }],
      },
    });
    getSubjects.mockResolvedValue({
      message: "ok",
      data: {
        totalActive: 6,
        rows: [{ id: "s1", name: "Polity", topicCount: 4, isActive: true }],
      },
    });
    getTopics.mockResolvedValue({
      message: "ok",
      data: {
        totalActive: 20,
        rows: [{ id: "t1", name: "Parliament", subjectId: "s1", subjectName: "Polity" }],
      },
    });
    getTags.mockResolvedValue({
      message: "ok",
      data: {
        totalActive: 15,
        rows: [
          {
            id: "g1",
            name: "Current",
            subjectId: "s1",
            subjectName: "Polity",
            topicName: "Parliament",
          },
        ],
      },
    });

    await renderLoadedDashboard();

    await openCard("Attempts");
    expect(await screen.findByText("NEET")).toBeInTheDocument();
    expect(screen.getByText("30m")).toBeInTheDocument();
    fireEvent.click(document.querySelector(".ant-modal-close")!);

    await openCard("Exams");
    expect(await screen.findByText("Civil service")).toBeInTheDocument();
    fireEvent.click(document.querySelector(".ant-modal-close")!);

    await openCard("Subjects");
    expect(await screen.findByText("Polity")).toBeInTheDocument();
    expect(screen.getByText("Yes")).toBeInTheDocument();
    fireEvent.click(document.querySelector(".ant-modal-close")!);

    await openCard("Chapters");
    expect(await screen.findByText("Parliament")).toBeInTheDocument();
    fireEvent.click(document.querySelector(".ant-modal-close")!);

    await openCard("Tags");
    expect(await screen.findByText("Current")).toBeInTheDocument();
  });

  it("shows active equation and counseling counts", async () => {
    await renderLoadedDashboard();

    const catalog = screen.getByRole("region", { name: "Catalog" });
    expect(catalog).toHaveTextContent("Active equations33");
    const premium = screen.getByRole("region", { name: "Premium Services" });
    expect(premium).toHaveTextContent("Active counseling requests7");
  });

  it("shows zero when the API omits the new counts", async () => {
    getSummary.mockResolvedValue({
      message: "ok",
      data: {
        ...summary,
        activeEquations: undefined,
        activeCounselingRequests: undefined,
      } as unknown as AdminDashboardSummary,
    });
    render(<AdminDashboardPage />);

    const catalog = await screen.findByRole("region", { name: "Catalog" });
    expect(catalog).toHaveTextContent("Active equations0");
    const premium = screen.getByRole("region", { name: "Premium Services" });
    expect(premium).toHaveTextContent("Active counseling requests0");
  });

  it("opens equations detail by subject and chapter", async () => {
    getEquations.mockResolvedValue({
      message: "ok",
      data: {
        totalActive: 33,
        bySubjectAndTopic: [
          {
            subjectId: "s1",
            subjectName: "Physics",
            topicId: "t1",
            topicName: "Optics",
            count: 21,
          },
          { subjectId: "", subjectName: "Unassigned", topicName: "No chapter", count: 12 },
        ],
      },
    });

    await renderLoadedDashboard();
    await openCard("Active equations");

    expect(await screen.findByText("Optics")).toBeInTheDocument();
    expect(screen.getByText("Physics")).toBeInTheDocument();
    expect(screen.getByText("No chapter")).toBeInTheDocument();
    expect(getEquations).toHaveBeenCalledTimes(1);
  });

  it("opens counseling detail with readable status names", async () => {
    getCounseling.mockResolvedValue({
      message: "ok",
      data: {
        totalActive: 7,
        byStatus: [
          { name: "booked", count: 4 },
          { name: "acknowledged", count: 3 },
          { name: "escalated", count: 0 },
        ],
      },
    });

    await renderLoadedDashboard();
    await openCard("Active counseling requests");

    expect(await screen.findByText("Booked")).toBeInTheDocument();
    expect(screen.getByText("Acknowledged")).toBeInTheDocument();
    expect(screen.getByText("escalated")).toBeInTheDocument();
    expect(getCounseling).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["Active equations", getEquations],
    ["Active counseling requests", getCounseling],
  ])("renders an empty table when %s detail has no rows", async (label, fetcher) => {
    (fetcher as Mock<() => Promise<unknown>>).mockResolvedValue({
      message: "ok",
      data: { totalActive: 0 },
    });

    await renderLoadedDashboard();
    await openCard(label);

    await waitFor(() =>
      expect(document.querySelector(".ant-modal .ant-empty")).toBeInTheDocument()
    );
  });

  it("shows a loader in the modal while details load", async () => {
    getUsers.mockReturnValue(new Promise(() => {}));
    await renderLoadedDashboard();
    await openCard("Active learners");
    expect(document.querySelector(".ant-modal")).toBeInTheDocument();
    expect(document.querySelector(".ant-modal .ant-spin")).toBeInTheDocument();
  });

  it("surfaces a summary fetch error and stays on the loader", async () => {
    getSummary.mockRejectedValue(new Error("nope"));
    render(<AdminDashboardPage />);

    await waitFor(() => expect(message.error).toHaveBeenCalled());
    expect(screen.queryByText("Dashboard")).not.toBeInTheDocument();
  });

  it("surfaces a detail fetch error", async () => {
    getUsers.mockRejectedValue(new Error("boom"));
    await renderLoadedDashboard();
    await openCard("Active learners");

    await waitFor(() => expect(message.error).toHaveBeenCalled());
  });

  it("shows the needs-attention banner when failed questions exist", async () => {
    await renderLoadedDashboard();

    expect(screen.getByText("3 questions are waiting for a fix.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Review failed questions/ })).toHaveAttribute(
      "href",
      "/admin/failed-questions"
    );
  });

  it("uses singular copy for one failed question and hides the banner at zero", async () => {
    getSummary.mockResolvedValue({ message: "ok", data: { ...summary, failedQuestions: 1 } });
    const { unmount } = render(<AdminDashboardPage />);
    expect(await screen.findByText("1 question is waiting for a fix.")).toBeInTheDocument();
    unmount();

    getSummary.mockResolvedValue({ message: "ok", data: { ...summary, failedQuestions: 0 } });
    render(<AdminDashboardPage />);
    expect(await screen.findByText("Dashboard")).toBeInTheDocument();
    expect(screen.queryByText("Needs attention")).not.toBeInTheDocument();
  });
});
