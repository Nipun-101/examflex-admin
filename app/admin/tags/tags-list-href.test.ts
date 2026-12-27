import { describe, expect, it } from "vitest";
import { tagsEditHref, tagsListHref } from "./tags-list-href";

describe("tags list hrefs", () => {
  it("returns plain paths without params", () => {
    expect(tagsListHref()).toBe("/admin/tags");
    expect(tagsListHref(null)).toBe("/admin/tags");
    expect(tagsEditHref("tag-1")).toBe("/admin/tags/tag-1");
  });

  it("keeps only the list params that have a value", () => {
    const params = new URLSearchParams(
      "page=2&limit=20&subjectId=s1&topicId=&other=x"
    );
    expect(tagsListHref(params)).toBe("/admin/tags?page=2&limit=20&subjectId=s1");
    expect(tagsEditHref("tag-1", params)).toBe(
      "/admin/tags/tag-1?page=2&limit=20&subjectId=s1"
    );
  });
});
