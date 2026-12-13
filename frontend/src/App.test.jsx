import { afterEach, expect, test, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App.jsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("Mark as read sends a PATCH with status Read and the row shows Read", async () => {
  const dune = { id: 1, title: "Dune", author: "Frank Herbert", status: "To read", rating: null };
  const fetchMock = vi.fn(async (url, options) => {
    if (options?.method === "PATCH") {
      return { ok: true, json: async () => ({ ...dune, status: "Read" }) };
    }
    return { ok: true, json: async () => [dune] };
  });
  vi.stubGlobal("fetch", fetchMock);
  const user = userEvent.setup();
  render(<App />);

  await user.click(await screen.findByRole("button", { name: "Mark as read" }));

  const patch = fetchMock.mock.calls.find(([, options]) => options?.method === "PATCH");
  expect(patch[0]).toBe("/api/books/1");
  expect(JSON.parse(patch[1].body)).toEqual({ status: "Read" });
  expect(await screen.findByRole("button", { name: "Mark as to read" })).toBeTruthy();
});

test("a title with only spaces shows 'Title required' and submits no book", async () => {
  const fetchMock = vi.fn(async () => ({ ok: true, json: async () => [] }));
  vi.stubGlobal("fetch", fetchMock);
  const user = userEvent.setup();
  render(<App />);
  await screen.findByText("Your shelf is ready for its first story.");
  fetchMock.mockClear();

  await user.type(screen.getByLabelText(/book title/i), "   ");
  await user.type(screen.getByLabelText(/author/i), "Frank Herbert");
  await user.click(screen.getByRole("button", { name: /add to my list/i }));

  expect(screen.getByText("Title required")).toBeTruthy();
  expect(fetchMock).not.toHaveBeenCalled();
});
