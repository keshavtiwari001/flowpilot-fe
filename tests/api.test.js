import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, apiFetch } from "../lib/api.js";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("apiFetch", () => {
  it("returns parsed JSON payload on 2xx responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ status: "ok", db: "connected" }), {
          status: 200,
          headers: { "content-type": "application/json" },
        })
      )
    );

    const data = await apiFetch("/api/health");
    expect(data).toEqual({ status: "ok", db: "connected" });
  });

  it("throws ApiError using the uniform backend error envelope", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: { code: "NOT_FOUND", message: "Route not found" },
          }),
          {
            status: 404,
            headers: { "content-type": "application/json" },
          }
        )
      )
    );

    await expect(apiFetch("/api/missing")).rejects.toSatisfy(
      (err) =>
        err instanceof ApiError &&
        err.status === 404 &&
        err.code === "NOT_FOUND" &&
        err.message === "Route not found"
    );
  });

  it("sends only one refresh request across concurrent 401 responses", async () => {
    let refreshCalls = 0;
    const callCounts = new Map();

    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(async (url) => {
        if (url === "/api/auth/refresh") {
          refreshCalls += 1;
          await new Promise((resolve) => setTimeout(resolve, 20));
          return new Response(JSON.stringify({ ok: true }), {
            status: 200,
            headers: { "content-type": "application/json" },
          });
        }

        const count = (callCounts.get(url) || 0) + 1;
        callCounts.set(url, count);

        if (count === 1) {
          return new Response(
            JSON.stringify({ error: { code: "TOKEN_EXPIRED", message: "Expired" } }),
            {
              status: 401,
              headers: { "content-type": "application/json" },
            }
          );
        }

        return new Response(JSON.stringify({ path: url, ok: true }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      })
    );

    const [first, second] = await Promise.all([
      apiFetch("/api/me"),
      apiFetch("/api/websites"),
    ]);

    expect(refreshCalls).toBe(1);
    expect(first).toEqual({ path: "/api/me", ok: true });
    expect(second).toEqual({ path: "/api/websites", ok: true });
  });
});
