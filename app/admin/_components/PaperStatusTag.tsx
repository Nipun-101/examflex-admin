import { Tag } from "antd";

/** Status cell shared by the published test lists. */
export function PaperStatusTag({
  isActive,
  isArchived,
}: {
  isActive: boolean;
  isArchived?: boolean;
}) {
  if (isArchived) return <Tag color="orange">Archived</Tag>;
  return (
    <Tag color={isActive ? "green" : "red"}>
      {isActive ? "Active" : "Inactive"}
    </Tag>
  );
}
