import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Journey from "./Journey";

describe("How it works journey section", () => {
  it("renders the heading, audience line and five numbered steps", () => {
    const html = renderToStaticMarkup(<Journey />);
    expect(html).toContain("How it works");
    expect(html).toContain("Who it is for");
    expect(html).toContain("a product or growth analyst");
    expect(html.match(/<li/g)).toHaveLength(5);
    for (const title of [
      "Pick a date range",
      "Read the headline numbers",
      "Inspect the trend",
      "Find where traffic comes from",
      "Act on the pages",
    ]) {
      expect(html).toContain(title);
    }
  });
});
