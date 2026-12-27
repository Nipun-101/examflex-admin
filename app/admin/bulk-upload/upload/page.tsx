"use client";

import { Button, Card, Form, Upload, message } from "antd";
import { Select, filterSelectOption } from "@/app/components/SearchableSelect";
import { InboxOutlined, PlusOutlined } from "@ant-design/icons";
import type { UploadFile } from "antd/es/upload/interface";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  catalogApi,
  ezPrepApiClient,
  type Tag,
} from "@/app/services/ezprep-api";
import { setFormValue, setFormValues } from "@/app/lib/form-store";
import { ChapterUi } from "@/app/lib/chapter-ui";
import { EditPageShell } from "@/app/components/PageLoader";
import { EzPrepApiError } from "@/app/services/ezprep-api/types";
import {
  BulkUploadPdfResponse,
  FALLBACK_PROMPT_ENHANCERS,
  LookupItem,
  PROMPT_ENHANCER_NONE_VALUE,
  PromptEnhancerCatalogItem,
  PromptEnhancersListResponse,
} from "../types";
import { CreateTagModal } from "./CreateTagModal";

/** Dropdown entry that opens the create popup. It is never a selected tag. */
const CREATE_TAG_OPTION = "__create_tag__";

export default function BulkUploadFormPage() {
  const [form] = Form.useForm();
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [lookupsLoading, setLookupsLoading] = useState(true);
  const [subjects, setSubjects] = useState<LookupItem[]>([]);
  const [topics, setTopics] = useState<LookupItem[]>([]);
  const [tags, setTags] = useState<LookupItem[]>([]);
  const [tagsLoading, setTagsLoading] = useState(false);
  const [exams, setExams] = useState<LookupItem[]>([]);
  const [promptEnhancers, setPromptEnhancers] = useState<
    PromptEnhancerCatalogItem[]
  >(FALLBACK_PROMPT_ENHANCERS);
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [tagsOpen, setTagsOpen] = useState(false);
  const [createTagOpen, setCreateTagOpen] = useState(false);

  const selectedSubject = Form.useWatch("subjectId", form);
  const selectedTopic = Form.useWatch("topicId", form);

  useEffect(() => {
    const fetchLookups = async () => {
      setLookupsLoading(true);
      try {
        const [subjectData, examData, enhancerResponse] = await Promise.all([
          catalogApi.listSubjects(),
          catalogApi.listAllExams(),
          ezPrepApiClient
            .get<PromptEnhancersListResponse>("/v1/imports/prompt-enhancers")
            .catch(() => null),
        ]);
        setSubjects(
          (subjectData.data || []).map((subject) => ({
            _id: subject.id,
            name: subject.name,
            topics: (subject.topics || []).map((topic) => ({
              _id: topic.id,
              name: topic.name,
            })),
          }))
        );
        setExams(examData.map((exam) => ({ _id: exam.id, name: exam.name })));
        if (enhancerResponse?.data?.length) {
          setPromptEnhancers(enhancerResponse.data);
        }
      } catch {
        message.error("Failed to load form options");
      } finally {
        setLookupsLoading(false);
      }
    };
    fetchLookups();
  }, []);

  useEffect(() => {
    setFormValues(form, [
      { name: "topicId", value: undefined },
      { name: "tagIds", value: undefined },
    ]);
    setTags([]);

    if (!selectedSubject) {
      setTopics([]);
      return;
    }

    const subject = subjects.find((s) => s._id === selectedSubject);
    setTopics(subject?.topics ?? []);
  }, [selectedSubject, subjects, form]);

  useEffect(() => {
    setFormValue(form, "tagIds", undefined);
    setTags([]);
    setTagsLoading(false);

    if (!selectedSubject || !selectedTopic) return;

    // Set by the cleanup, so a slow response for an earlier chapter is dropped.
    let stale = false;
    const fetchTags = async () => {
      setTagsLoading(true);
      try {
        const tags = await catalogApi.listAllTags({
          subjectId: selectedSubject,
          topicId: selectedTopic,
        });
        if (stale) return;
        setTags(
          tags.map((tag) => ({
            _id: tag.id,
            name: tag.name,
          }))
        );
      } catch {
        if (!stale) message.error("Failed to fetch tags");
      } finally {
        if (!stale) setTagsLoading(false);
      }
    };
    fetchTags();
    return () => {
      stale = true;
    };
  }, [selectedSubject, selectedTopic, form]);

  const handleTagCreated = (tag: Tag) => {
    setTags((current) =>
      [...current, { _id: tag.id, name: tag.name }].sort((a, b) =>
        a.name.localeCompare(b.name)
      )
    );
    const selected: string[] = form.getFieldValue("tagIds") ?? [];
    setFormValue(form, "tagIds", [...selected, tag.id]);
  };

  const subjectOption = subjects.find((s) => s._id === selectedSubject);
  const topicOption = topics.find((t) => t._id === selectedTopic);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();

      if (fileList.length === 0) {
        message.error("Please upload a PDF file");
        return;
      }

      const file = fileList[0].originFileObj;
      if (!file) {
        message.error("Invalid file");
        return;
      }

      setSubmitting(true);

      const formData = new FormData();
      formData.append("subjectId", values.subjectId);
      formData.append("topicId", values.topicId);
      formData.append("file", file);

      for (const examId of values.examIds as string[]) {
        formData.append("examIds", examId);
      }

      const tagIds = values.tagIds as string[] | undefined;
      if (tagIds?.length) {
        for (const tagId of tagIds) {
          formData.append("tagIds", tagId);
        }
      }

      const selectedEnhancer = values.promptEnhancer as string | undefined;
      if (
        selectedEnhancer &&
        selectedEnhancer !== PROMPT_ENHANCER_NONE_VALUE
      ) {
        formData.append("promptEnhancers", selectedEnhancer);
      }

      const response = await ezPrepApiClient.post<BulkUploadPdfResponse>(
        "/v1/imports/upload-pdf",
        formData
      );

      message.success(response.message || "PDF uploaded successfully");
      router.push("/admin/bulk-upload");
    } catch (error) {
      if (error instanceof EzPrepApiError) {
        message.error(error.message);
      } else if (!(error as { errorFields?: unknown }).errorFields) {
        message.error("Failed to upload PDF");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <EditPageShell loading={lookupsLoading}>
    <div className="p-6">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Upload PDF</h1>
        <Button onClick={() => router.push("/admin/bulk-upload")}>Cancel</Button>
      </div>

      <Card>
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          initialValues={{ promptEnhancer: PROMPT_ENHANCER_NONE_VALUE }}
        >
          <Form.Item
            name="file"
            hidden
            rules={[{ required: true, message: "Please upload a PDF file" }]}
          >
            <input type="hidden" />
          </Form.Item>
          <Form.Item label="PDF File">
            <Upload.Dragger
              accept=".pdf,application/pdf"
              maxCount={1}
              fileList={fileList}
              beforeUpload={(file) => {
                const isPdf =
                  file.type === "application/pdf" ||
                  file.name.toLowerCase().endsWith(".pdf");
                if (!isPdf) {
                  message.error("Only PDF files are accepted");
                  return Upload.LIST_IGNORE;
                }
                setFileList([
                  {
                    uid: file.uid,
                    name: file.name,
                    status: "done",
                    originFileObj: file,
                  },
                ]);
                setFormValue(form, "file", file.name);
                return false;
              }}
              onRemove={() => {
                setFileList([]);
                setFormValue(form, "file", undefined);
              }}
            >
              <p className="ant-upload-drag-icon">
                <InboxOutlined />
              </p>
              <p className="ant-upload-text">
                Click or drag a PDF file to upload
              </p>
              <p className="ant-upload-hint">Only PDF files are accepted</p>
            </Upload.Dragger>
          </Form.Item>

          <Form.Item
            name="subjectId"
            label="Subject"
            rules={[{ required: true, message: "Please select a subject" }]}
          >
            <Select
              placeholder="Select subject"
              options={subjects.map((s) => ({ value: s._id, label: s.name }))}
            />
          </Form.Item>

          <Form.Item
            name="topicId"
            // UI: Chapter — backend field: topicId
            label={ChapterUi.singular}
            rules={[{ required: true, message: ChapterUi.selectRequired }]}
          >
            <Select
              placeholder={ChapterUi.selectPlaceholder}
              disabled={!selectedSubject}
              options={topics.map((t) => ({ value: t._id, label: t.name }))}
            />
          </Form.Item>

          <Form.Item
            name="tagIds"
            label="Tags (optional)"
            getValueFromEvent={(ids: string[]) =>
              ids.filter((id) => id !== CREATE_TAG_OPTION)
            }
          >
            <Select
              mode="multiple"
              placeholder="Select tags"
              disabled={!selectedSubject || !selectedTopic}
              loading={tagsLoading}
              open={tagsOpen}
              onOpenChange={setTagsOpen}
              onSelect={(value: string) => {
                if (value !== CREATE_TAG_OPTION) return;
                setTagsOpen(false);
                setCreateTagOpen(true);
              }}
              filterOption={(input, option) =>
                option?.value === CREATE_TAG_OPTION ||
                filterSelectOption(input, option)
              }
              options={[
                ...tags.map((t) => ({ value: t._id, label: t.name })),
                {
                  value: CREATE_TAG_OPTION,
                  label: (
                    <span className="font-semibold">
                      <PlusOutlined aria-hidden="true" /> Create New
                    </span>
                  ),
                  disabled: tagsLoading,
                },
              ]}
              allowClear
            />
          </Form.Item>

          <Form.Item
            name="examIds"
            label="Associated Exams"
            rules={[
              { required: true, message: "Please select at least one exam" },
            ]}
          >
            <Select
              mode="multiple"
              placeholder="Select exams"
              options={exams.map((e) => ({ value: e._id, label: e.name }))}
            />
          </Form.Item>

          <Form.Item
            name="promptEnhancer"
            label="Prompt Enhancers"
            extra="Leave as None for standard papers. Use Shared passage for RC-style groups, or More than one correct when some items need statement-style rewriting."
          >
            <Select
              options={[
                { value: PROMPT_ENHANCER_NONE_VALUE, label: "None" },
                ...promptEnhancers.map((enhancer) => ({
                  value: enhancer.id,
                  label: enhancer.label,
                })),
              ]}
            />
          </Form.Item>

          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              loading={submitting || lookupsLoading}
              disabled={lookupsLoading}
            >
              Upload
            </Button>
          </Form.Item>
        </Form>
      </Card>

      {/* Outside the upload form so creating a tag never submits the upload. */}
      {subjectOption && topicOption ? (
        <CreateTagModal
          open={createTagOpen}
          subject={{ id: subjectOption._id, name: subjectOption.name }}
          chapter={{ id: topicOption._id, name: topicOption.name }}
          onClose={() => setCreateTagOpen(false)}
          onCreated={handleTagCreated}
        />
      ) : null}
    </div>
    </EditPageShell>
  );
}
