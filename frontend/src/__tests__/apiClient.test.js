import apiClient, { UNREADABLE_REPLY_MESSAGE } from "../lib/api";

test("turns unauthorized API responses into a useful session message", async () => {
  const expiryListener = jest.fn();
  window.addEventListener("educlub:auth-expired", expiryListener);
  const response = {
    headers: { get: () => "application/json" },
    json: async () => ({ error: "Access token required" }),
    ok: false,
    status: 401,
    statusText: "Unauthorized",
  };

  await expect(apiClient.parseResponse(response)).rejects.toThrow(
    "Your session has expired. Please sign in again, then retry."
  );
  expect(expiryListener).toHaveBeenCalledTimes(1);
  window.removeEventListener("educlub:auth-expired", expiryListener);
});

test("does not expire the session for an ordinary permission denial", async () => {
  const expiryListener = jest.fn();
  window.addEventListener("educlub:auth-expired", expiryListener);
  const response = {
    headers: { get: () => "application/json" },
    json: async () => ({ error: "Insufficient permissions" }),
    ok: false,
    status: 403,
    statusText: "Forbidden",
  };

  await expect(apiClient.parseResponse(response)).rejects.toThrow("Insufficient permissions");
  expect(expiryListener).not.toHaveBeenCalled();
  window.removeEventListener("educlub:auth-expired", expiryListener);
});

test("downloads a PDF response with its server-provided filename", async () => {
  const originalFetch = global.fetch;
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    status: 200,
    headers: {
      get: (name) =>
        name.toLowerCase() === "content-disposition"
          ? 'attachment; filename="educlub-lists.pdf"'
          : "application/pdf",
    },
    blob: async () => new Blob(["pdf"], { type: "application/pdf" }),
  });

  const result = await apiClient.download("/courses/1/modules/2/pdf");

  expect(result.filename).toBe("educlub-lists.pdf");
  expect(result.blob.type).toBe("application/pdf");
  global.fetch = originalFetch;
});

// A firewall or filter page answered with 200 used to reach the page as
// { error: "<html>..." }, and Courses/Learners crashed on "m.filter is not a function".
test("a successful reply that is not JSON is an error, not data", async () => {
  const response = {
    headers: { get: () => "text/html; charset=UTF-8" },
    text: async () => "<html><body>Checking your browser...</body></html>",
    ok: true,
    status: 200,
    statusText: "OK",
  };

  await expect(apiClient.parseResponse(response)).rejects.toThrow(UNREADABLE_REPLY_MESSAGE);
});

test("JSON and No Content replies still succeed", async () => {
  const json = {
    headers: { get: () => "application/json; charset=utf-8" },
    json: async () => [{ id: 1 }],
    ok: true,
    status: 200,
  };
  const empty = { headers: { get: () => null }, text: async () => "", ok: true, status: 204 };

  await expect(apiClient.parseResponse(json)).resolves.toEqual([{ id: 1 }]);
  await expect(apiClient.parseResponse(empty)).resolves.toBeDefined();
});

// A reply cut off part way under load used to reach the page as { error }, and
// Learner progress crashed on "z.forEach is not a function".
test("a JSON reply that breaks off part way is an error, not data", async () => {
  const response = {
    headers: { get: () => "application/json; charset=utf-8" },
    json: async () => {
      throw new SyntaxError("Unexpected end of JSON input");
    },
    ok: true,
    status: 200,
  };

  await expect(apiClient.parseResponse(response)).rejects.toThrow(UNREADABLE_REPLY_MESSAGE);
});

test("getList refuses an answer that is not a list", async () => {
  const get = jest.spyOn(apiClient, "get");
  const quiet = jest.spyOn(console, "error").mockImplementation(() => {});
  get.mockResolvedValueOnce([{ id: 1 }]).mockResolvedValueOnce({ courses: [] });

  await expect(apiClient.getList("/courses")).resolves.toEqual([{ id: 1 }]);
  await expect(apiClient.getList("/courses")).rejects.toThrow(UNREADABLE_REPLY_MESSAGE);

  get.mockRestore();
  quiet.mockRestore();
});
