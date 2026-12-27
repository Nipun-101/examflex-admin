"use client";

import { Button, Card, Form, Input, Table, Typography, message } from "antd";
import {
  ConsolePageShell,
  DependentFilter,
  FilterSelect,
  ListToolbar,
} from "../_components/console-list";
import { Select } from "@/app/components/SearchableSelect";
import { PlusOutlined } from "@ant-design/icons";
import { Suspense, useEffect, useRef, useState } from "react";
import { Breakpoint } from "antd/es/_util/responsiveObserver";
import { showConfirmModal } from "@/components/ConfirmModal";
import { setFormValue } from "@/app/lib/form-store";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PageLoader } from "@/app/components/PageLoader";
import { tagsEditHref } from "./tags-list-href";
import {
  catalogApi,
  formatEzPrepError,
  refId,
  type NamedRef,
  type Subject,
  type Tag,
} from "@/app/services/ezprep-api";
import { ChapterUi } from "@/app/lib/chapter-ui";

const { Title } = Typography;

interface SubjectOption {
  value: string;
  label: string;
  topics: NamedRef[];
}

const DEFAULT_PAGE_SIZE = 10;

function parsePositiveInt(value: string | null, fallback: number) {
  const parsed = Number.parseInt(value || "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function TagsPageContent() {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [tableLoading, setTableLoading] = useState(true);
  const [tags, setTags] = useState<Tag[]>([]);
  const [total, setTotal] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const latestRequest = useRef(0);
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [topics, setTopics] = useState<{ value: string; label: string }[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const page = parsePositiveInt(searchParams?.get("page") ?? null, 1);
  const pageSize = parsePositiveInt(
    searchParams?.get("limit") ?? null,
    DEFAULT_PAGE_SIZE
  );
  const filterSubject = searchParams?.get("subjectId") || null;
  // A chapter only applies under its subject, so ignore a stray topicId.
  const filterTopic = filterSubject
    ? searchParams?.get("topicId") || null
    : null;
  const filterTopics =
    subjects.find((subject) => subject.value === filterSubject)?.topics ?? [];

  const updateQuery = (
    updates: Record<string, string | number | null | undefined>
  ) => {
    const next = new URLSearchParams(searchParams?.toString());
    Object.entries(updates).forEach(([key, value]) => {
      if (value == null || value === "") {
        next.delete(key);
      } else {
        next.set(key, String(value));
      }
    });
    const query = next.toString();
    if (!pathname) return;
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const subjectName = (value: Tag["subject"]) => {
    const id = refId(value);
    return subjects.find((subject) => subject.value === id)?.label || id || "-";
  };

  const topicName = (value: Tag["topic"]) => {
    const id = refId(value);
    for (const subject of subjects) {
      const topic = subject.topics?.find((item) => item.id === id);
      if (topic) return topic.name;
    }
    return id || "-";
  };

  const columns = [
    {
      title: "Name",
      dataIndex: "name",
      key: "name",
    },
    {
      title: "Description",
      dataIndex: "description",
      key: "description",
      responsive: ["sm", "md", "lg", "xl", "xxl"] as Breakpoint[],
      render: (text: string) => text || "-",
    },
    {
      title: "Subject",
      dataIndex: "subject",
      key: "subject",
      render: (subject: Tag["subject"]) => subjectName(subject),
    },
    {
      title: ChapterUi.singular,
      dataIndex: "topic",
      key: "topic",
      render: (topic: Tag["topic"]) => topicName(topic),
    },
    {
      title: "Actions",
      key: "actions",
      render: (record: Tag) => (
        <>
          <Button
            type="link"
            size="small"
            onClick={() =>
              router.push(tagsEditHref(record.id, searchParams))
            }
          >
            Edit
          </Button>
          <Button
            type="link"
            size="small"
            danger
            onClick={() => handleDelete(record.id)}
          >
            Delete
          </Button>
        </>
      ),
    },
  ];

  const fetchTags = async () => {
    const requestId = ++latestRequest.current;
    setTableLoading(true);
    try {
      const data = await catalogApi.listTags({
        page,
        limit: pageSize,
        subjectId: filterSubject || undefined,
        topicId: filterTopic || undefined,
        sortBy: "updatedAt",
      });
      if (requestId !== latestRequest.current) return;
      const rows = data.data || [];
      const totalPages = data.pagination?.totalPages ?? 0;
      setTags(rows);
      setTotal(data.pagination?.total ?? 0);
      // Deleting the last tag on a page would otherwise leave it empty.
      if (rows.length === 0 && totalPages > 0 && page > totalPages) {
        updateQuery({ page: totalPages });
      }
    } catch (error) {
      if (requestId !== latestRequest.current) return;
      message.error(formatEzPrepError(error, "Failed to fetch tags"));
    } finally {
      if (requestId === latestRequest.current) setTableLoading(false);
    }
  };

  const fetchSubjects = async () => {
    try {
      const data = await catalogApi.listSubjects();
      setSubjects(
        (data.data || []).map((subject: Subject) => ({
          value: subject.id,
          label: subject.name,
          topics: subject.topics || [],
        }))
      );
    } catch (error) {
      message.error(formatEzPrepError(error, "Failed to fetch subjects"));
    }
  };

  const fetchTopicsBySubject = (subjectId: string) => {
    const subject = subjects.find((item) => item.value === subjectId);
    setTopics(
      subject?.topics?.map((topic) => ({
        value: topic.id,
        label: topic.name,
      })) || []
    );
  };

  useEffect(() => {
    void fetchTags();
  }, [page, pageSize, filterSubject, filterTopic, reloadKey]);

  const reloadTags = () => setReloadKey((key) => key + 1);

  useEffect(() => {
    fetchSubjects();
  }, []);

  const handleSubjectChange = (value: string) => {
    setSelectedSubject(value);
    setFormValue(form, "topic", undefined);
    fetchTopicsBySubject(value);
  };

  const handleSubmit = async (values: {
    name: string;
    description?: string;
    subject: string;
    topic: string;
  }) => {
    setLoading(true);
    try {
      await catalogApi.createTag(values);
      message.success("Tag created successfully");
      form.resetFields();
      setSelectedSubject(null);
      setTopics([]);
      // The new tag is the most recently updated, so it is on the first page.
      if (page > 1) {
        updateQuery({ page: null });
      } else {
        reloadTags();
      }
    } catch (error) {
      message.error(formatEzPrepError(error, "Failed to create tag"));
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    showConfirmModal({
      title: "Delete Tag",
      content:
        "Are you sure you want to delete this tag? This action cannot be undone.",
      onConfirm: async () => {
        setTableLoading(true);
        try {
          await catalogApi.deleteTag(id);
          message.success("Tag deleted successfully");
          reloadTags();
        } catch (error) {
          message.error(formatEzPrepError(error, "Failed to delete tag"));
        } finally {
          setTableLoading(false);
        }
      },
    });
  };

  return (
    <ConsolePageShell eyebrow="Catalog" title="Tags">
      <Card
        title={
          <Title level={4} className="mb-0">
            Add New Tag
          </Title>
        }
        className="w-full shadow-sm"
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          className="max-w-4xl"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Form.Item
              label="Tag Name"
              name="name"
              rules={[{ required: true, message: "Please enter tag name" }]}
            >
              <Input placeholder="Enter tag name" size="large" />
            </Form.Item>

            <Form.Item label="Description" name="description">
              <Input.TextArea
                placeholder="Enter tag description"
                size="large"
                autoSize={{ minRows: 2, maxRows: 6 }}
              />
            </Form.Item>

            <Form.Item
              label="Subject"
              name="subject"
              rules={[{ required: true, message: "Please select a subject" }]}
            >
              <Select
                placeholder="Select subject"
                size="large"
                options={subjects}
                optionFilterProp="label"
                showSearch
                onChange={handleSubjectChange}
              />
            </Form.Item>

            <Form.Item
              // UI: Chapter — backend field: topic
              label={ChapterUi.singular}
              name="topic"
              rules={[{ required: true, message: ChapterUi.selectRequired }]}
            >
              <Select
                placeholder={
                  selectedSubject
                    ? ChapterUi.selectPlaceholder
                    : "Please select a subject first"
                }
                size="large"
                options={topics}
                optionFilterProp="label"
                showSearch
                disabled={!selectedSubject}
              />
            </Form.Item>
          </div>

          <Form.Item className="mb-0">
            <Button
              type="primary"
              htmlType="submit"
              size="large"
              icon={<PlusOutlined />}
              loading={loading}
            >
              Create Tag
            </Button>
          </Form.Item>
        </Form>
      </Card>

      <Card
        title={
          <Title level={4} className="mb-0">
            Tags List
          </Title>
        }
        className="shadow-sm"
      >
        <div className="-mx-4 -mt-4 sm:-mx-5 sm:-mt-5">
          <ListToolbar>
            <FilterSelect
              aria-label="Filter by subject"
              placeholder="Filter by subject"
              allowClear
              value={filterSubject}
              onChange={(value) =>
                updateQuery({ subjectId: value, topicId: null, page: null })
              }
              options={subjects.map(({ value, label }) => ({ value, label }))}
            />
            <DependentFilter
              enabled={Boolean(filterSubject)}
              hint="Pick a subject first"
              aria-label={ChapterUi.filterPlaceholder}
              placeholder={ChapterUi.filterPlaceholder}
              allowClear
              value={filterTopic}
              onChange={(value) => updateQuery({ topicId: value, page: null })}
              options={filterTopics.map((topic) => ({
                value: topic.id,
                label: topic.name,
              }))}
            />
          </ListToolbar>
        </div>
        <Table
          columns={columns}
          dataSource={tags}
          loading={tableLoading}
          scroll={{ x: true }}
          rowKey="id"
          pagination={{
            current: page,
            pageSize,
            total,
            position: ["bottomCenter"],
            showSizeChanger: true,
            showTotal: (total) => `Total ${total} tags`,
            onChange: (nextPage, nextSize) => {
              updateQuery({
                page: nextPage > 1 ? nextPage : null,
                limit: nextSize === DEFAULT_PAGE_SIZE ? null : nextSize,
              });
            },
          }}
        />
      </Card>
    </ConsolePageShell>
  );
}

export default function TagsPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <TagsPageContent />
    </Suspense>
  );
}
