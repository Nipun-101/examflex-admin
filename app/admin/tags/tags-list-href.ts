export const TAGS_LIST_QUERY_KEYS = [
  "page",
  "limit",
  "subjectId",
  "topicId",
] as const;

type ReadableParams = { get(name: string): string | null } | null;

function tagsListQuery(params?: ReadableParams): string {
  const next = new URLSearchParams();
  if (params) {
    for (const key of TAGS_LIST_QUERY_KEYS) {
      const value = params.get(key);
      if (value) {
        next.set(key, value);
      }
    }
  }
  const query = next.toString();
  return query ? `?${query}` : "";
}

export function tagsListHref(params?: ReadableParams): string {
  return `/admin/tags${tagsListQuery(params)}`;
}

export function tagsEditHref(tagId: string, params?: ReadableParams): string {
  return `/admin/tags/${tagId}${tagsListQuery(params)}`;
}
