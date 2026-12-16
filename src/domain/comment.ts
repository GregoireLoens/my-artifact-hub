import { z } from "zod";

export const commentAnchorSchema = z
  .object({
    kind: z.enum(["text_range", "block", "slide_object", "page"]),
    from: z.number().int().min(0).max(10_000_000).optional(),
    to: z.number().int().min(0).max(10_000_000).optional(),
    blockId: z.string().trim().min(1).max(200).optional(),
    slideIndex: z.number().int().min(0).max(1000).optional(),
    quote: z.string().trim().min(1).max(500).optional(),
  })
  .superRefine((anchor, ctx) => {
    if (anchor.kind === "text_range") {
      if (anchor.from === undefined || anchor.to === undefined) {
        ctx.addIssue({ code: "custom", message: "text_range anchors require from and to." });
      } else if (anchor.to <= anchor.from) {
        ctx.addIssue({ code: "custom", message: "text_range anchor must cover at least one character." });
      }
    }
    if (anchor.kind === "block" && !anchor.blockId) {
      ctx.addIssue({ code: "custom", message: "block anchors require blockId." });
    }
    if (anchor.kind === "slide_object" && anchor.slideIndex === undefined) {
      ctx.addIssue({ code: "custom", message: "slide_object anchors require slideIndex." });
    }
  });

export type CommentAnchor = z.infer<typeof commentAnchorSchema>;
