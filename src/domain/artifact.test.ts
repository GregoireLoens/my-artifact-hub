import { describe, expect, it } from "vitest";
import {
  ContentValidationError,
  VersionConflictError,
  assertExpectedVersion,
  validateContent,
  validateCreateInput,
} from "./artifact";

describe("artifact domain", () => {
  it("accepts a valid HTML artifact", () => {
    const input = validateCreateInput({
      type: "html",
      title: "Dashboard",
      content: { kind: "html", html: "<main>Hello</main>" },
    });
    expect(input.type).toBe("html");
  });

  it("rejects a mismatched content kind", () => {
    expect(() =>
      validateContent("doc", { kind: "html", html: "<p>nope</p>" }),
    ).toThrow(ContentValidationError);
  });

  it("rejects empty slides", () => {
    expect(() =>
      validateContent("slides", { kind: "slides", slides: [] }),
    ).toThrow(ContentValidationError);
  });

  it("detects stale writes", () => {
    expect(() => assertExpectedVersion(4, 3)).toThrow(VersionConflictError);
    expect(() => assertExpectedVersion(4, 3)).toThrow(/changed/);
  });

  it("accepts a valid document", () => {
    const content = validateContent("doc", {
      kind: "doc",
      markdown: "# Launch\n\nPlan.",
    });
    expect(content.kind).toBe("doc");
  });
});
