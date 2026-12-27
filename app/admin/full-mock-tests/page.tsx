"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Button,
  Card,
  Input,
  Modal,
  Space,
  Spin,
  Table,
  Tag,
  message,
} from "antd";
import { ConsolePageShell } from "../_components/console-list";
import { PaperStatusTag } from "../_components/PaperStatusTag";
import { PublishedPaperActions } from "../_components/PublishedPaperActions";
import { Select } from "@/app/components/SearchableSelect";
import { DownOutlined, UpOutlined } from "@ant-design/icons";
import { Breakpoint } from "antd/es/_util/responsiveObserver";
import { useRouter } from "next/navigation";
import { showConfirmModal } from "@/components/ConfirmModal";
import {
  describeGenerateDraftError,
  formatEzPrepError,
  fullMockApi,
  type GenerateDraftError,
} from "./api";
import { ExamGeneratePanel } from "./ExamGeneratePanel";
import {
  questionPreviewOnRow,
  stopQuestionRowToggle,
} from "./questionTableExpand";
import type {
  DraftListItem,
  FullMockExamListItem,
  FullMockTestListItem,
  SubjectDifficultySplit,
} from "./types";

const { Search } = Input;

const DRAFT_STATUS_COLORS: Record<string, string> = {
  REVIEW: "blue",
  GENERATING: "orange",
  PUBLISHING: "orange",
};

export default function FullMockTestsPage() {
  const router = useRouter();
  const [exams, setExams] = useState<FullMockExamListItem[]>([]);
  const [examLoading, setExamLoading] = useState(true);
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  /** Only one exam row shows its generate panel at a time. */
  const [expandedExamId, setExpandedExamId] = useState<string | null>(null);
  const [generateError, setGenerateError] = useState<{
    examId: string;
    error: GenerateDraftError;
  } | null>(null);
  const [examSearch, setExamSearch] = useState("");
  const [examPagination, setExamPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  });

  const [draftExamId, setDraftExamId] = useState<string | undefined>();
  const [drafts, setDrafts] = useState<DraftListItem[]>([]);
  const [draftsLoading, setDraftsLoading] = useState(true);
  const [discardingId, setDiscardingId] = useState<string | null>(null);
  const [draftPagination, setDraftPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  });

  const [publishedExamId, setPublishedExamId] = useState<string | undefined>();
  const [examOptions, setExamOptions] = useState<
    { value: string; label: string }[]
  >([]);
  const [published, setPublished] = useState<FullMockTestListItem[]>([]);
  const [publishedLoading, setPublishedLoading] = useState(true);
  const [publishedPagination, setPublishedPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  });

  const fetchExams = useCallback(async () => {
    setExamLoading(true);
    try {
      const response = await fullMockApi.listExams({
        page: examPagination.current,
        limit: examPagination.pageSize,
        search: examSearch.trim() || undefined,
      });
      setExams(response.data || []);
      setExamPagination((prev) => ({
        ...prev,
        total: response.pagination?.total ?? 0,
      }));
    } catch (error) {
      message.error(formatEzPrepError(error, "Failed to fetch exams"));
    } finally {
      setExamLoading(false);
    }
  }, [examPagination.current, examPagination.pageSize, examSearch]);

  const fetchDrafts = useCallback(async () => {
    setDraftsLoading(true);
    try {
      const response = await fullMockApi.listDrafts({
        examId: draftExamId,
        page: draftPagination.current,
        limit: draftPagination.pageSize,
      });
      setDrafts(response.data || []);
      setDraftPagination((prev) => ({
        ...prev,
        total: response.pagination?.total ?? 0,
      }));
    } catch (error) {
      message.error(formatEzPrepError(error, "Failed to fetch drafts"));
    } finally {
      setDraftsLoading(false);
    }
  }, [draftExamId, draftPagination.current, draftPagination.pageSize]);

  const fetchPublished = useCallback(async () => {
    setPublishedLoading(true);
    try {
      const response = await fullMockApi.listPublished({
        examId: publishedExamId,
        page: publishedPagination.current,
        limit: publishedPagination.pageSize,
      });
      setPublished(response.data || []);
      setPublishedPagination((prev) => ({
        ...prev,
        total: response.pagination?.total ?? 0,
      }));
    } catch (error) {
      message.error(
        formatEzPrepError(error, "Failed to fetch published full mocks")
      );
    } finally {
      setPublishedLoading(false);
    }
  }, [
    publishedExamId,
    publishedPagination.current,
    publishedPagination.pageSize,
  ]);

  useEffect(() => {
    void fetchExams();
  }, [fetchExams]);

  useEffect(() => {
    void fetchDrafts();
  }, [fetchDrafts]);

  useEffect(() => {
    void fetchPublished();
  }, [fetchPublished]);

  const examFilterOptions = Array.from(
    new Map(
      [
        ...examOptions.map((exam) => [exam.value, exam.label] as const),
        ...exams.map((exam) => [exam.id, exam.examName] as const),
        ...drafts.map((item) => [item.examId, item.examName] as const),
        ...published
          .filter((item) => item.exam?.id)
          .map((item) => [item.exam!.id, item.exam!.name] as const),
      ].map((entry) => [entry[0], { value: entry[0], label: entry[1] }])
    ).values()
  );

  const loadExamFilterOptions = async (open: boolean) => {
    if (!open || examOptions.length) return;
    try {
      const response = await fullMockApi.listExams({ page: 1, limit: 100 });
      setExamOptions(
        (response.data || []).map((exam) => ({
          value: exam.id,
          label: exam.examName,
        }))
      );
    } catch {
      // Table rows and published exams still populate the filter.
    }
  };

  const handleGenerate = async (
    examId: string,
    distribution?: SubjectDifficultySplit[]
  ) => {
    setGeneratingId(examId);
    setGenerateError(null);
    try {
      const response = await fullMockApi.createDraft(examId, distribution);
      message.success(response.message || "Draft generated");
      router.push(`/admin/full-mock-tests/drafts/${response.data.id}`);
    } catch (error) {
      const described = describeGenerateDraftError(error);
      setGenerateError({ examId, error: described });
      message.error(described.summary);
      setGeneratingId(null);
    }
  };

  /** Open this exam's panel (closing any other); toggling the open row closes it. */
  const toggleExamRow = (examId: string) => {
    if (generatingId) return;
    setExpandedExamId((current) => (current === examId ? null : examId));
  };

  const handleDiscardDraft = (draft: DraftListItem) => {
    showConfirmModal({
      title: "Discard Draft",
      content:
        "Discard this draft? Question usage is not incremented. This cannot be undone.",
      onConfirm: async () => {
        setDiscardingId(draft.id);
        try {
          const response = await fullMockApi.discardDraft(draft.id);
          message.success(response.message || "Draft discarded");
          await fetchDrafts();
        } catch (error) {
          message.error(formatEzPrepError(error, "Failed to discard draft"));
        } finally {
          setDiscardingId(null);
        }
      },
    });
  };

  const examColumns = [
    {
      title: "Exam Name",
      dataIndex: "examName",
      key: "examName",
    },
    {
      title: "Duration",
      dataIndex: "duration",
      key: "duration",
      responsive: ["md", "lg", "xl", "xxl"] as Breakpoint[],
      render: (duration?: string) => duration || "-",
    },
    {
      title: "Questions",
      dataIndex: "questions",
      key: "questions",
      render: (value?: number) => value ?? "-",
    },
    {
      title: "Total Marks",
      dataIndex: "totalMarks",
      key: "totalMarks",
      responsive: ["md", "lg", "xl", "xxl"] as Breakpoint[],
      render: (value?: number) => value ?? "-",
    },
    {
      title: "Category",
      dataIndex: "category",
      key: "category",
      responsive: ["lg", "xl", "xxl"] as Breakpoint[],
      render: (value?: string) => value || "-",
    },
    {
      title: "Exam Group",
      dataIndex: "examGroup",
      key: "examGroup",
      responsive: ["xl", "xxl"] as Breakpoint[],
      render: (value?: string) => value || "-",
    },
    {
      title: "Subjects",
      dataIndex: "subjects",
      key: "subjects",
      render: (subjects: string[]) =>
        subjects?.length ? subjects.join(", ") : "-",
    },
    {
      title: "Mode",
      dataIndex: "mode",
      key: "mode",
      responsive: ["md", "lg", "xl", "xxl"] as Breakpoint[],
      render: (mode: string) => (
        <Tag color={mode === "Session-wise" ? "purple" : "blue"}>{mode}</Tag>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      render: (record: FullMockExamListItem) => {
        const open = expandedExamId === record.id;
        return (
          <Button
            type="primary"
            size="small"
            icon={open ? <UpOutlined /> : <DownOutlined />}
            disabled={!!generatingId}
            aria-expanded={open}
            onClick={(event) => {
              stopQuestionRowToggle(event);
              toggleExamRow(record.id);
            }}
          >
            Configure
          </Button>
        );
      },
    },
  ];

  const draftColumns = [
    {
      title: "Exam",
      dataIndex: "examName",
      key: "examName",
      render: (name: string) => <Tag color="cyan">{name || "N/A"}</Tag>,
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status: string) => (
        <Tag color={DRAFT_STATUS_COLORS[status] || "default"}>{status}</Tag>
      ),
    },
    {
      title: "Questions",
      dataIndex: "totalQuestions",
      key: "totalQuestions",
    },
    {
      title: "Total Marks",
      dataIndex: "totalMarks",
      key: "totalMarks",
      responsive: ["md", "lg", "xl", "xxl"] as Breakpoint[],
      render: (value?: number) => value ?? "-",
    },
    {
      title: "Duration",
      dataIndex: "duration",
      key: "duration",
      responsive: ["md", "lg", "xl", "xxl"] as Breakpoint[],
      render: (duration: number | undefined, record: DraftListItem) => {
        if (record.isSessionWise) {
          return <Tag color="purple">Session-wise</Tag>;
        }
        return duration != null ? `${duration} mins` : "-";
      },
    },
    {
      title: "Updated",
      dataIndex: "updatedAt",
      key: "updatedAt",
      responsive: ["lg", "xl", "xxl"] as Breakpoint[],
      render: (value?: string) =>
        value ? new Date(value).toLocaleString() : "-",
    },
    {
      title: "Actions",
      key: "actions",
      render: (record: DraftListItem) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            onClick={() =>
              router.push(`/admin/full-mock-tests/drafts/${record.id}`)
            }
          >
            Edit
          </Button>
          <Button
            type="link"
            size="small"
            danger
            loading={discardingId === record.id}
            disabled={!!discardingId || record.status !== "REVIEW"}
            onClick={() => handleDiscardDraft(record)}
          >
            Discard
          </Button>
        </Space>
      ),
    },
  ];

  const handleDeleted = () => {
    // Deleting the only row of a later page steps back one page.
    if (published.length === 1 && publishedPagination.current > 1) {
      setPublishedPagination((prev) => ({ ...prev, current: prev.current - 1 }));
    } else {
      void fetchPublished();
    }
  };

  const publishedColumns = [
    {
      title: "Test Title",
      dataIndex: "title",
      key: "title",
      render: (title?: string) => title || "-",
    },
    {
      title: "Duration",
      dataIndex: "durationInMinutes",
      key: "duration",
      responsive: ["md", "lg", "xl", "xxl"] as Breakpoint[],
      render: (duration: number) => `${duration} mins`,
    },
    {
      title: "Questions",
      dataIndex: "totalQuestions",
      key: "totalQuestions",
    },
    {
      title: "Total Marks",
      dataIndex: "totalMarks",
      key: "totalMarks",
      responsive: ["md", "lg", "xl", "xxl"] as Breakpoint[],
      render: (value?: number) => value ?? "-",
    },
    {
      title: "Exam",
      dataIndex: "exam",
      key: "exam",
      render: (exam: FullMockTestListItem["exam"]) => (
        <Tag color="cyan">{exam?.name || "N/A"}</Tag>
      ),
    },
    {
      title: "Mode",
      dataIndex: "isSessionWise",
      key: "isSessionWise",
      responsive: ["md", "lg", "xl", "xxl"] as Breakpoint[],
      render: (isSessionWise: boolean) => (
        <Tag color={isSessionWise ? "purple" : "blue"}>
          {isSessionWise ? "Session-wise" : "Mixed"}
        </Tag>
      ),
    },
    {
      title: "Status",
      dataIndex: "isActive",
      key: "isActive",
      responsive: ["lg", "xl", "xxl"] as Breakpoint[],
      render: (isActive: boolean, record: FullMockTestListItem) => (
        <PaperStatusTag isActive={isActive} isArchived={record.isArchived} />
      ),
    },
    {
      title: "Actions",
      key: "actions",
      render: (record: FullMockTestListItem) => (
        <PublishedPaperActions
          paper={record}
          onView={() => router.push(`/admin/full-mock-tests/${record.id}`)}
          onChanged={() => void fetchPublished()}
          onDeleted={handleDeleted}
        />
      ),
    },
  ];

  return (
    <ConsolePageShell eyebrow="Papers" title="Full mock tests">

        <Card title="Generate from Exam">
          <p className="text-gray-500 mb-4">
            Pick an exam blueprint and set the easy / medium / hard mix for each
            subject. The server samples a full paper to match subject quotas,
            your difficulty mix, marks, and timers. You review and optionally replace
            questions, then publish. Leaving review keeps the draft so you can
            continue later. Nothing is written to published mock tests until
            publish.
          </p>
          <Search
            placeholder="Search exams"
            allowClear
            className="max-w-sm mb-4"
            onSearch={(value) => {
              setExamSearch(value);
              setExamPagination((prev) => ({ ...prev, current: 1 }));
            }}
          />
          <Table
            columns={examColumns}
            dataSource={exams}
            rowKey="id"
            loading={examLoading}
            scroll={{ x: true }}
            onRow={() => questionPreviewOnRow()}
            expandable={{
              expandedRowRender: (record) => (
                <ExamGeneratePanel
                  key={record.id}
                  exam={record}
                  generating={generatingId === record.id}
                  disabled={!!generatingId}
                  error={
                    generateError?.examId === record.id
                      ? generateError.error
                      : null
                  }
                  onGenerate={(distribution) =>
                    void handleGenerate(record.id, distribution)
                  }
                />
              ),
              expandedRowKeys: expandedExamId ? [expandedExamId] : [],
              onExpand: (_expanded, record) => toggleExamRow(record.id),
              expandRowByClick: true,
              showExpandColumn: false,
            }}
            pagination={{
              current: examPagination.current,
              pageSize: examPagination.pageSize,
              total: examPagination.total,
              onChange: (page, pageSize) => {
                setExamPagination((prev) => ({
                  ...prev,
                  current: page,
                  pageSize: pageSize || prev.pageSize,
                }));
              },
            }}
          />
        </Card>

        <Card title="Drafts">
          <p className="text-gray-500 mb-4">
            Open drafts awaiting review. Edit to replace questions and publish,
            or discard. Published mocks cannot be edited or discarded from here.
          </p>
          <Space className="mb-4" wrap>
            <Select
              placeholder="All exams"
              className="min-w-[280px]"
              allowClear
              showSearch
              optionFilterProp="label"
              options={examFilterOptions}
              onOpenChange={loadExamFilterOptions}
              value={draftExamId}
              onChange={(value) => {
                setDraftExamId(value);
                setDraftPagination((prev) => ({ ...prev, current: 1 }));
              }}
            />
          </Space>
          <Table
            columns={draftColumns}
            dataSource={drafts}
            rowKey="id"
            loading={draftsLoading}
            scroll={{ x: true }}
            locale={{
              emptyText: draftExamId
                ? "No open drafts for this exam"
                : "No open drafts",
            }}
            pagination={{
              current: draftPagination.current,
              pageSize: draftPagination.pageSize,
              total: draftPagination.total,
              onChange: (page, pageSize) => {
                setDraftPagination((prev) => ({
                  ...prev,
                  current: page,
                  pageSize: pageSize || prev.pageSize,
                }));
              },
            }}
          />
        </Card>

        <Card title="Published Full Mocks">
          <Space className="mb-4" wrap>
            <Select
              placeholder="All exams"
              className="min-w-[280px]"
              allowClear
              showSearch
              optionFilterProp="label"
              options={examFilterOptions}
              onOpenChange={loadExamFilterOptions}
              value={publishedExamId}
              onChange={(value) => {
                setPublishedExamId(value);
                setPublishedPagination((prev) => ({ ...prev, current: 1 }));
              }}
            />
          </Space>
          <Table
            columns={publishedColumns}
            dataSource={published}
            rowKey="id"
            scroll={{ x: true }}
            loading={publishedLoading}
            locale={{
              emptyText: publishedExamId
                ? "No published full mocks for this exam"
                : "No published full mocks yet",
            }}
            pagination={{
              current: publishedPagination.current,
              pageSize: publishedPagination.pageSize,
              total: publishedPagination.total,
              onChange: (page, pageSize) => {
                setPublishedPagination((prev) => ({
                  ...prev,
                  current: page,
                  pageSize: pageSize || prev.pageSize,
                }));
              },
            }}
          />
        </Card>

      <Modal
        open={!!generatingId}
        footer={null}
        closable={false}
        maskClosable={false}
        centered
        width={400}
      >
        <div className="flex flex-col items-center py-8 gap-5">
          <Spin size="large" />
          <div className="text-center">
            <div className="text-lg font-medium">Generating full mock draft</div>
            <p className="text-gray-600 mt-2">
              Sampling questions from the exam blueprint. This can take a few
              seconds.
            </p>
          </div>
        </div>
      </Modal>
    </ConsolePageShell>
  );
}
