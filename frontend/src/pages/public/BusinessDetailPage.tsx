import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Bot, CheckCircle2 } from "lucide-react";
import { catalogueApi } from "../../services/api";
import type { BusinessServiceItem } from "../../types";
import { useAssistant } from "../../context/AssistantContext";
import { Navbar } from "../../components/layout/Navbar";
import { Footer } from "../../components/layout/Footer";
import { LeadForm } from "../../components/leads/LeadForm";
import { Card } from "../../components/ui/Card";
import { LoadingSkeleton } from "../../components/ui/LoadingSkeleton";

export function BusinessDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { askAi, setPageContext } = useAssistant();
  const [service, setService] = useState<BusinessServiceItem | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    catalogueApi
      .getBusinessServiceDetail(slug)
      .then((res) => {
        setService(res);
        document.title = `${res.title} | NexaFlow AI`;
        setPageContext({
          page_type: "business_service",
          entity_slug: res.slug,
          entity_title: res.title,
        });
      })
      .catch(() => setService(null))
      .finally(() => setLoading(false));
  }, [slug, setPageContext]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        {loading ? (
          <LoadingSkeleton rows={6} />
        ) : !service ? (
          <div className="py-16 text-center">
            <h1 className="text-2xl font-bold">Business Service Not Found</h1>
            <Link to="/business" className="mt-3 inline-block text-sm font-semibold text-[#4F46E5]">
              &larr; Back to Business Solutions
            </Link>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <Link
                to="/business"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#111827]"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> All Business Solutions
              </Link>
              <h1 className="text-3xl font-bold text-[#111827]">{service.title}</h1>
              <p className="text-sm leading-relaxed text-[#64748B]">{service.summary}</p>

              <button
                type="button"
                onClick={() =>
                  askAi(`How does ${service.title} work and what problem does it solve?`, {
                    page_type: "business_service",
                    entity_slug: service.slug,
                    entity_title: service.title,
                  })
                }
                className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#111827] hover:bg-slate-50 cursor-pointer"
              >
                <Bot className="h-4 w-4 text-[#4F46E5]" />
                Ask AI About This Solution
              </button>

              <Card className="p-6 space-y-4">
                <div>
                  <h2 className="text-sm font-bold text-[#111827]">Business Problem</h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                    {service.problem_statement}
                  </p>
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#111827]">Proposed Solution</h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                    {service.proposed_solution}
                  </p>
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#111827]">Workflow Overview</h2>
                  <p className="mt-1 rounded-lg bg-[#F8FAFC] p-3 text-xs text-[#111827] border border-[#E2E8F0]">
                    {service.workflow_explanation}
                  </p>
                </div>
              </Card>

              <Card className="p-6">
                <h2 className="text-sm font-bold text-[#111827]">Intended Benefits &amp; Use Cases</h2>
                <ul className="mt-3 space-y-2">
                  {service.intended_benefits.map((b, i) => (
                    <li key={i} className="flex items-center gap-2 text-xs text-[#111827]">
                      <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>

            <div className="lg:col-span-5">
              <Card className="p-6">
                <h2 className="text-lg font-bold text-[#111827]">Request Consultation</h2>
                <p className="mt-1 mb-4 text-xs text-[#64748B]">
                  Submit your business requirements for our team to review (no automated booking
                  is claimed).
                </p>
                <LeadForm
                  preselectedService={service.title}
                  source="Business Page"
                  enquiryType="business"
                  entityType="business_service"
                  entityId={service.id}
                />
              </Card>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
