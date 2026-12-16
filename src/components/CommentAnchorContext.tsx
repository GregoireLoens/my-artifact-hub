"use client";

import { createContext, useContext, useState } from "react";
import type { CommentAnchor } from "@/domain/comment";

type CommentAnchorContextValue = {
  anchor: CommentAnchor | null;
  setAnchor: (anchor: CommentAnchor | null) => void;
  canComment: boolean;
};

const CommentAnchorContext = createContext<CommentAnchorContextValue | null>(null);

export function CommentAnchorProvider({
  children,
  canComment,
}: {
  children: React.ReactNode;
  canComment: boolean;
}) {
  const [anchor, setAnchor] = useState<CommentAnchor | null>(null);
  return (
    <CommentAnchorContext.Provider value={{ anchor, setAnchor, canComment }}>
      {children}
    </CommentAnchorContext.Provider>
  );
}

export function useCommentAnchor(): CommentAnchorContextValue | null {
  return useContext(CommentAnchorContext);
}
