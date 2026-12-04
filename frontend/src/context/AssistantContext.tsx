import React, { createContext, useContext, useState } from "react";
import type { PageContext } from "../types";

interface AssistantContextValue {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  pageContext: PageContext;
  setPageContext: (ctx: PageContext) => void;
  prefillPrompt: { text: string; nonce: number } | null;
  askAi: (promptText: string, ctx?: PageContext) => void;
}

const AssistantContext = createContext<AssistantContextValue | undefined>(undefined);

export function AssistantProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [pageContext, setPageContext] = useState<PageContext>({ page_type: "general" });
  const [prefillPrompt, setPrefillPrompt] = useState<{ text: string; nonce: number } | null>(
    null
  );

  const askAi = (promptText: string, ctx?: PageContext) => {
    if (ctx) setPageContext(ctx);
    setPrefillPrompt({ text: promptText, nonce: Date.now() });
    setIsOpen(true);
  };

  return (
    <AssistantContext.Provider
      value={{ isOpen, setIsOpen, pageContext, setPageContext, prefillPrompt, askAi }}
    >
      {children}
    </AssistantContext.Provider>
  );
}

export function useAssistant() {
  const ctx = useContext(AssistantContext);
  if (!ctx) throw new Error("useAssistant must be used inside AssistantProvider");
  return ctx;
}
