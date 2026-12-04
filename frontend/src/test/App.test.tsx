import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import App from "../App";

describe("NexaFlow AI 2.0 Frontend", () => {
  beforeEach(() => {
    window.HTMLElement.prototype.scrollIntoView = vi.fn();
    window.HTMLElement.prototype.scrollTo = vi.fn();
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) => {
        if (url.includes("/api/categories")) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: () =>
              Promise.resolve([
                {
                  id: 1,
                  slug: "artificial-intelligence",
                  name: "Artificial Intelligence",
                  description: "AI & ML",
                  icon: "Sparkles",
                  display_order: 1,
                  course_count: 3,
                },
              ]),
          });
        }
        if (url.includes("/api/courses")) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: () => Promise.resolve({ items: [], total: 0, page: 1, page_size: 6, total_pages: 1 }),
          });
        }
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve([]),
        });
      })
    );
  });

  it("renders 2.0 Coursera-style homepage, explore navigation, and floating AI counsellor", async () => {
    render(<App />);
    expect(screen.getByText(/Learn today\. Lead tomorrow\./i)).toBeInTheDocument();
    expect(screen.getAllByText(/Explore Courses/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Ask AI Counsellor/i)).toBeInTheDocument();
    expect(await screen.findByText(/Artificial Intelligence/i)).toBeInTheDocument();
  });
});
