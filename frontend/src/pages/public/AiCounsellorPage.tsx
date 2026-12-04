import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Navbar } from "../../components/layout/Navbar";
import { Footer } from "../../components/layout/Footer";
import { ChatAssistant } from "../../components/chatbot/ChatAssistant";
import { LeadForm } from "../../components/leads/LeadForm";

export function AiCounsellorPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedService, setSelectedService] = useState<string | null>(null);
  const [convId, setConvId] = useState<string | null>(null);

  useEffect(() => {
    document.title = "AI Career Counsellor | NexaFlow AI";
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#4F46E5]">
            Personalized Learning &amp; Career Guidance
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#111827] sm:text-3xl">
            NexaFlow AI Career Counsellor
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Ask about courses, compare programs, get pathway recommendations, or submit an enquiry
            with prefilled context.
          </p>
        </div>

        <ChatAssistant
          fullPage
          pageContext={{ page_type: "ai_counsellor" }}
          onOpenLeadForm={(service, cid) => {
            setSelectedService(service ?? null);
            setConvId(cid ?? null);
            setModalOpen(true);
          }}
        />
      </main>
      <Footer />

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h2 className="text-lg font-bold text-[#111827]">Submit an Enquiry</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <LeadForm
              preselectedService={selectedService}
              source="Chatbot"
              conversationId={convId}
            />
          </div>
        </div>
      )}
    </div>
  );
}
