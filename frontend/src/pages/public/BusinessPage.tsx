import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Bot, Briefcase } from "lucide-react";
import { catalogueApi } from "../../services/api";
import type { BusinessServiceItem } from "../../types";
import { useAssistant } from "../../context/AssistantContext";
import { Navbar } from "../../components/layout/Navbar";
import { Footer } from "../../components/layout/Footer";
import { Card } from "../../components/ui/Card";
import { LoadingSkeleton } from "../../components/ui/LoadingSkeleton";

export function BusinessPage() {
  const { askAi, setPageContext } = useAssistant();
  const [services, setServices] = useState<BusinessServiceItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = "Business Automation Solutions | NexaFlow AI";
    setPageContext({ page_type: "business_solutions" });
    catalogueApi
      .getBusinessServices()
      .then(setServices)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [setPageContext]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />
      <main className="flex-1">
        <section className="border-b border-[#E2E8F0] bg-[#0F172A] text-white">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#14B8A6]">
                <Briefcase className="h-4 w-4" /> NexaFlow for Businesses
              </span>
              <h1 className="mt-3 text-3xl font-bold sm:text-4xl">
                AI Assistants &amp; Workflow Automation for Growing Teams
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                Deploy grounded customer assistants, automated lead qualification, and resilient
                multi-step workflows tailored to your operations.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/contact"
                  className="rounded-lg bg-[#4F46E5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4338CA]"
                >
                  Request Consultation
                </Link>
                <button
                  type="button"
                  onClick={() =>
                    askAi("How can NexaFlow AI help automate my business workflows?", {
                      page_type: "business_solutions",
                    })
                  }
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 cursor-pointer"
                >
                  <Bot className="h-4 w-4 text-[#14B8A6]" />
                  Ask AI About Business Solutions
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          {loading ? (
            <LoadingSkeleton rows={6} />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((s) => (
                <Card key={s.id} className="flex flex-col justify-between p-6">
                  <div>
                    <h2 className="text-base font-bold text-[#111827]">{s.title}</h2>
                    <p className="mt-2 text-xs leading-relaxed text-[#64748B]">{s.summary}</p>
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {s.intended_benefits.slice(0, 3).map((b) => (
                        <span
                          key={b}
                          className="rounded bg-[#EEF2FF] px-2 py-0.5 text-[11px] font-medium text-[#4F46E5]"
                        >
                          {b}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-[#E2E8F0] pt-4">
                    <Link
                      to={`/business/${s.slug}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#4F46E5] hover:underline"
                    >
                      View Solution <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() =>
                        askAi(`Explain how ${s.title} works for a business.`, {
                          page_type: "business_service",
                          entity_slug: s.slug,
                          entity_title: s.title,
                        })
                      }
                      className="text-xs font-semibold text-[#64748B] hover:text-[#111827] cursor-pointer"
                    >
                      Ask AI
                    </button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}
