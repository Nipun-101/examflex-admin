"use client";

import { useState } from "react";
import { Button, Input, Modal, Space, Tooltip, message } from "antd";
import {
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  InboxOutlined,
  RollbackOutlined,
} from "@ant-design/icons";
import { showConfirmModal } from "@/components/ConfirmModal";
import {
  formatEzPrepError,
  publishedPapersApi,
  type ApiMessageResponse,
} from "@/app/services/ezprep-api";

export interface PublishedPaper {
  id: string;
  title?: string | null;
  isArchived?: boolean;
  hasAttempts?: boolean;
}

type PublishedPaperActionsProps = {
  paper: PublishedPaper;
  onView: () => void;
  onChanged: () => void;
  onDeleted: () => void;
};

export const HAS_ATTEMPTS_HINT = "Can't be deleted, users have attempts";

/** Matches the API limit on titles. */
const TITLE_MAX_LENGTH = 200;

export function PublishedPaperActions({
  paper,
  onView,
  onChanged,
  onDeleted,
}: PublishedPaperActionsProps) {
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const name = paper.title || "Untitled test";
  // Delete only when the API has said there are no attempts.
  const canDelete = paper.hasAttempts === false;

  const run = async (
    request: () => Promise<ApiMessageResponse>,
    success: string,
    failure: string,
    done: () => void
  ): Promise<boolean> => {
    setBusy(true);
    try {
      const response = await request();
      message.success(response.message || success);
      done();
      return true;
    } catch (error) {
      message.error(formatEzPrepError(error, failure));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const openEditor = () => {
    setTitle(paper.title ?? "");
    setEditing(true);
  };

  const saveTitle = async () => {
    const next = title.trim();
    if (!next) return;
    const saved = await run(
      () => publishedPapersApi.rename(paper.id, next),
      "Title updated",
      "Failed to update title",
      onChanged
    );
    if (saved) setEditing(false);
  };

  const toggleArchive = () => {
    const archiving = !paper.isArchived;
    showConfirmModal({
      title: archiving ? "Archive Test" : "Unarchive Test",
      content: archiving
        ? `Archive "${name}"? No new attempts can start. Users who attempted it can still resume and review.`
        : `Unarchive "${name}"? Users will be able to attempt it again.`,
      onConfirm: () => {
        void run(
          () =>
            archiving
              ? publishedPapersApi.archive(paper.id)
              : publishedPapersApi.unarchive(paper.id),
          archiving ? "Test archived" : "Test unarchived",
          archiving ? "Failed to archive test" : "Failed to unarchive test",
          onChanged
        );
      },
    });
  };

  const remove = () => {
    showConfirmModal({
      title: "Delete Test",
      content: `Delete "${name}"? It will be removed for everyone.`,
      onConfirm: () => {
        void run(
          () => publishedPapersApi.remove(paper.id),
          "Test deleted",
          "Failed to delete test",
          onDeleted
        );
      },
    });
  };

  const archiveLabel = paper.isArchived ? "Unarchive" : "Archive";

  const deleteButton = (
    <Button
      type="text"
      danger
      aria-label="Delete"
      icon={<DeleteOutlined />}
      disabled={!canDelete || busy}
      onClick={remove}
    />
  );

  return (
    <Space size={0}>
      <Tooltip title="View">
        <Button
          type="text"
          aria-label="View"
          icon={<EyeOutlined />}
          onClick={onView}
        />
      </Tooltip>
      <Tooltip title="Edit title">
        <Button
          type="text"
          aria-label="Edit title"
          icon={<EditOutlined />}
          disabled={busy}
          onClick={openEditor}
        />
      </Tooltip>
      <Tooltip title={archiveLabel}>
        <Button
          type="text"
          aria-label={archiveLabel}
          icon={paper.isArchived ? <RollbackOutlined /> : <InboxOutlined />}
          disabled={busy}
          onClick={toggleArchive}
        />
      </Tooltip>
      {paper.hasAttempts ? (
        // A disabled button takes no focus or tap, so the wrapper carries the hint.
        <Tooltip title={HAS_ATTEMPTS_HINT} trigger={["hover", "focus", "click"]}>
          <span
            tabIndex={0}
            aria-label={`Delete. ${HAS_ATTEMPTS_HINT}`}
            className="inline-block cursor-not-allowed"
          >
            {deleteButton}
          </span>
        </Tooltip>
      ) : (
        <Tooltip title="Delete">{deleteButton}</Tooltip>
      )}
      <Modal
        title="Edit title"
        open={editing}
        okText="Save"
        confirmLoading={busy}
        okButtonProps={{ disabled: !title.trim() }}
        onOk={() => void saveTitle()}
        onCancel={() => setEditing(false)}
        destroyOnHidden
      >
        <Input
          aria-label="Test title"
          value={title}
          maxLength={TITLE_MAX_LENGTH}
          onChange={(event) => setTitle(event.target.value)}
          onPressEnter={() => {
            if (!busy) void saveTitle();
          }}
        />
      </Modal>
    </Space>
  );
}
