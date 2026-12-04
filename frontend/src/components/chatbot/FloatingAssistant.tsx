import { useState } from "react";
import { useLocation } from "react-router-dom";
import { Bot, X } from "lucide-react";
import { useAssistant } from "../../context/AssistantContext";
import { ChatAssistant } from "./ChatAssistant";
import { LeadForm } from "../leads/LeadForm";

export function FloatingAssistant() {
  const location = useLocation();
  const { isOpen, setIsOpen, pageContext, prefillPrompt } = useAssistant();
  const [enquiryModal, setEnquiryModal] = useState<{
    open: boolean;
    service: string | null;
    conversationId: string | null;
  }>({ open: false, service: null, conversationId: null });

  // Hide floating widget on full-page AI counsellor and admin routes
  if (location.pathname === "/ai-assistant" || location.pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open AI Career Counsellor"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-[#4F46E5] px-4 py-3 text-xs font-semibold text-white shadow-lg transition-transform hover:scale-105 hover:bg-[#4338CA] cursor-pointer"
        >
          <Bot className="h-4 w-4 text-[#14B8A6]" />
          <span>Ask AI Counsellor</span>
        </button>
      )}

      {isOpen && (
        <div className="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] max-w-md shadow-2xl">
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Minimize AI Assistant"
              className="absolute -top-3 -right-2 z-10 flex h-7 w-7 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#111827] shadow-md hover:bg-slate-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            <ChatAssistant
              pageContext={pageContext}
              prefillPrompt={prefillPrompt}
              onOpenLeadForm={(service, convId) => {
                setIsOpen(false);
                setEnquiryModal({
                  open: true,
                  service: service ?? null,
                  conversationId: convId ?? null,
                });
              }}
            />
          </div>
        </div>
      )}

      {enquiryModal.open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="floating-enquiry-title"
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <div>
                <h2 id="floating-enquiry-title" className="text-lg font-bold text-[#111827]">
                  Submit an Enquiry
                </h2>
                <p className="text-xs text-[#64748B]">
                  Receive an instant reference number once your enquiry is logged.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEnquiryModal({ open: false, service: null, conversationId: null })}
                aria-label="Close enquiry modal"
                className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <LeadForm
              preselectedService={enquiryModal.service}
              source="Chatbot"
              conversationId={enquiryModal.conversationId}
            />
          </div>
        </div>
      )}
    </>
  );
}
