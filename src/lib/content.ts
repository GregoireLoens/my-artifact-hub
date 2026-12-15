import { contentSchemas, type ArtifactType } from "@/domain/artifact";

const csp = [
  "default-src 'none'",
  "img-src data: blob:",
  "style-src 'unsafe-inline'",
  "font-src data:",
  "script-src 'unsafe-inline'",
  "connect-src 'none'",
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

export function parseContent(type: ArtifactType, value: unknown) {
  const parsed = contentSchemas[type].safeParse(value);
  if (!parsed.success) {
    if (type === "html") return { kind: "html" as const, html: "<p>Invalid artifact content.</p>" };
    if (type === "slides") return { kind: "slides" as const, slides: [{ title: "Invalid artifact", body: "" }] };
    return { kind: type, markdown: "Invalid artifact content." } as const;
  }
  return parsed.data;
}

export function secureArtifactHtml(html: string): string {
  const meta = `<meta http-equiv="Content-Security-Policy" content="${csp}">`;
  if (/<head[^>]*>/i.test(html)) {
    return html.replace(/<head[^>]*>/i, (match) => `${match}${meta}`);
  }
  return `<!doctype html><html><head>${meta}</head><body>${html}</body></html>`;
}

export function slidesFromContent(value: unknown): { title: string; body: string }[] {
  if (
    typeof value === "object" &&
    value !== null &&
    "slides" in value &&
    Array.isArray((value as { slides?: unknown }).slides)
  ) {
    return (value as { slides: { title?: unknown; body?: unknown }[] }).slides.map((slide) => ({
      title: typeof slide.title === "string" ? slide.title : "",
      body: typeof slide.body === "string" ? slide.body : "",
    }));
  }
  return [{ title: "Untitled slide", body: "" }];
}
