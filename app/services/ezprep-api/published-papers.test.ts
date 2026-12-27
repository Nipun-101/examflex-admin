import { beforeEach, describe, expect, it, vi } from "vitest";
import { ezPrepApiClient } from "./browser-client";
import { publishedPapersApi } from "./published-papers";

vi.mock("./browser-client", () => ({
  ezPrepApiClient: { post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("publishedPapersApi", () => {
  it("calls the admin paper endpoints", async () => {
    await publishedPapersApi.archive("p1");
    await publishedPapersApi.unarchive("p1");
    await publishedPapersApi.rename("p1", "New");
    await publishedPapersApi.remove("a/b");

    expect(ezPrepApiClient.post).toHaveBeenNthCalledWith(
      1,
      "/v1/admin/papers/p1/archive"
    );
    expect(ezPrepApiClient.post).toHaveBeenNthCalledWith(
      2,
      "/v1/admin/papers/p1/unarchive"
    );
    expect(ezPrepApiClient.patch).toHaveBeenCalledWith(
      "/v1/admin/papers/p1/title",
      { title: "New" }
    );
    expect(ezPrepApiClient.delete).toHaveBeenCalledWith(
      "/v1/admin/papers/a%2Fb"
    );
  });
});
