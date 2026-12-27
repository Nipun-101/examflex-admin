"use client";

import { Form, Input, Modal, message } from "antd";
import { useState } from "react";
import {
  catalogApi,
  formatEzPrepError,
  type Tag,
} from "@/app/services/ezprep-api";
import { ChapterUi } from "@/app/lib/chapter-ui";

interface CreateTagValues {
  name: string;
  description?: string;
}

interface CreateTagModalProps {
  open: boolean;
  subject: { id: string; name: string };
  chapter: { id: string; name: string };
  onClose: () => void;
  onCreated: (tag: Tag) => void;
}

/** Creates a tag under an already chosen subject and chapter. */
export function CreateTagModal({
  open,
  subject,
  chapter,
  onClose,
  onCreated,
}: CreateTagModalProps) {
  const [form] = Form.useForm<CreateTagValues>();
  const [creating, setCreating] = useState(false);

  const close = () => {
    form.resetFields();
    onClose();
  };

  const handleCreate = async ({ name, description }: CreateTagValues) => {
    setCreating(true);
    try {
      const { data } = await catalogApi.createTag({
        name: name.trim(),
        description: description?.trim(),
        subject: subject.id,
        topic: chapter.id,
      });
      message.success("Tag created successfully");
      onCreated(data);
      close();
    } catch (error) {
      message.error(formatEzPrepError(error, "Failed to create tag"));
    } finally {
      setCreating(false);
    }
  };

  return (
    <Modal
      title="Create New Tag"
      open={open}
      okText="Create Tag"
      confirmLoading={creating}
      onOk={() => form.submit()}
      onCancel={close}
      cancelButtonProps={{ disabled: creating }}
      closable={!creating}
      maskClosable={!creating}
      keyboard={!creating}
      destroyOnHidden
    >
      <dl className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="min-w-0">
          <dt className="text-console-muted">Subject</dt>
          <dd className="m-0 break-words font-semibold">{subject.name}</dd>
        </div>
        <div className="min-w-0">
          {/* UI: Chapter — backend field: topic */}
          <dt className="text-console-muted">{ChapterUi.singular}</dt>
          <dd className="m-0 break-words font-semibold">{chapter.name}</dd>
        </div>
      </dl>
      <Form form={form} layout="vertical" onFinish={handleCreate}>
        <Form.Item
          label="Tag Name"
          name="name"
          rules={[
            {
              required: true,
              whitespace: true,
              message: "Please enter tag name",
            },
          ]}
        >
          <Input placeholder="Enter tag name" maxLength={100} />
        </Form.Item>
        <Form.Item label="Description" name="description">
          <Input.TextArea
            placeholder="Enter tag description"
            autoSize={{ minRows: 2, maxRows: 6 }}
          />
        </Form.Item>
        {/* Lets Enter in the name field submit. */}
        <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
      </Form>
    </Modal>
  );
}
