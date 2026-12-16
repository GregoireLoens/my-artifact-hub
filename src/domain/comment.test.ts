import { describe, expect, it } from "vitest";
import { commentAnchorSchema } from "./comment";

describe("comment anchors", () => {
  it("accepts a quoted text range anchor", () => {
    const anchor = commentAnchorSchema.parse({
      kind: "text_range",
      from: 4,
      to: 12,
      quote: "launch date",
    });
    expect(anchor.kind).toBe("text_range");
  });

  it("rejects an empty or inverted text range", () => {
    expect(() => commentAnchorSchema.parse({ kind: "text_range", from: 10, to: 10 })).toThrow();
    expect(() => commentAnchorSchema.parse({ kind: "text_range", from: 12, to: 4 })).toThrow();
  });

  it("requires a slide index for slide anchors and a block id for block anchors", () => {
    expect(() => commentAnchorSchema.parse({ kind: "slide_object" })).toThrow();
    expect(() => commentAnchorSchema.parse({ kind: "block" })).toThrow();
    expect(commentAnchorSchema.parse({ kind: "slide_object", slideIndex: 2 }).kind).toBe("slide_object");
  });

  it("accepts a page-level anchor", () => {
    expect(commentAnchorSchema.parse({ kind: "page" }).kind).toBe("page");
  });
});
