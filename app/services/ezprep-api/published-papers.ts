import { ezPrepApiClient } from "./browser-client";
import type { ApiMessageResponse } from "./envelope";

const base = (id: string) => `/v1/admin/papers/${encodeURIComponent(id)}`;

/** Changes allowed on a published test of any type. */
export const publishedPapersApi = {
  archive(id: string) {
    return ezPrepApiClient.post<ApiMessageResponse>(`${base(id)}/archive`);
  },

  unarchive(id: string) {
    return ezPrepApiClient.post<ApiMessageResponse>(`${base(id)}/unarchive`);
  },

  rename(id: string, title: string) {
    return ezPrepApiClient.patch<ApiMessageResponse>(`${base(id)}/title`, {
      title,
    });
  },

  remove(id: string) {
    return ezPrepApiClient.delete<ApiMessageResponse>(base(id));
  },
};
