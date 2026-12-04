import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Bot, Compass } from "lucide-react";
import { catalogueApi } from "../../services/api";
import type { CareerPathwayDetail } from "../../types";
import { useAssistant } from "../../context/AssistantContext";
import { Navbar } from "../../components/layout/Navbar";
import { Footer } from "../../components/layout/Footer";
import { Card } from "../../components/ui/Card";
import { LoadingSkeleton } from "../../components/ui/LoadingSkeleton";

export function CareerPathDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { askAi, setPageContext } = useAssistant();
  const [pathway, setPathway] = useState<CareerPathwayDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    catalogueApi
      .getCareerPathwayDetail(slug)
      .then((res) => {
        setPathway(res);
        document.title = `${res.title} Pathway | NexaFlow AI`;
        setPageContext({
          page_type: "career_pathway",
          entity_slug: res.slug,
          entity_title: res.title,
        });
      })
      .catch(() => setPathway(null))
      .finally(() => setLoading(false));
  }, [slug, setPageContext]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />
      <main className="flex-1">
        {loading ? (
          <div className="mx-auto max-w-5xl px-4 py-12">
            <LoadingSkeleton rows={6} />
          </div>
        ) : !pathway ? (
          <div className="mx-auto max-w-2xl px-4 py-20 text-center">
            <h1 className="text-2xl font-bold text-[#111827]">Career Pathway Not Found</h1>
            <Link to="/career-pathways" className="mt-4 inline-block text-sm font-semibold text-[#4F46E5]">
              &larr; Back to Career Pathways
            </Link>
          </div>
        ) : (
          <>
            <section className="border-b border-[#E2E8F0] bg-[#0F172A] text-white">
              <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
                <Link
                  to="/career-pathways"
                  className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> All Career Pathways
                </Link>
                <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-[#14B8A6]">
                  <Compass className="h-4 w-4" /> Career Pathway Roadmap (Demonstration)
                </div>
                <h1 className="mt-2 text-3xl font-bold sm:text-4xl">{pathway.title}</h1>
                <p className="mt-3 max-w-2xl text-sm text-slate-300">{pathway.description}</p>
                <button
                  type="button"
                  onClick={() =>
                    askAi(
                      `Create a personalized version of the ${pathway.title} pathway based on my background.`,
                      {
                        page_type: "career_pathway",
                        entity_slug: pathway.slug,
                        entity_title: pathway.title,
                      }
                    )
                  }
                  className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#4F46E5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4338CA] cursor-pointer"
                >
                  <Bot className="h-4 w-4" />
                  Personalize with AI Counsellor
                </button>
              </div>
            </section>

            <div className="mx-auto max-w-5xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
              <div>
                <h2 className="text-xl font-bold text-[#111827]">Recommended Learning Sequence</h2>
                <div className="mt-5 space-y-4">
                  {pathway.steps.map((step) => (
                    <Card key={step.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#4F46E5]">
                          Step {step.step_order}
                        </span>
                        <h3 className="mt-0.5 text-base font-bold text-[#111827]">{step.title}</h3>
                        <p className="mt-1 text-xs text-[#64748B]">{step.description}</p>
                      </div>
                      {step.course_slug && (
                        <Link
                          to={`/courses/${step.course_slug}`}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs font-semibold text-[#4F46E5] hover:bg-[#EEF2FF]"
                        >
                          {step.course_title}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      )}
                    </Card>
                  ))}
                </div>
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                <Card className="p-6">
                  <h3 className="text-sm font-bold text-[#111827]">Required Skills</h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {pathway.required_skills.map((s) => (
                      <span
                        key={s}
                        className="rounded-md bg-[#EEF2FF] px-2.5 py-1 text-xs font-semibold text-[#4F46E5]"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </Card>
                <Card className="p-6">
                  <h3 className="text-sm font-bold text-[#111827]">Suggested Practical Projects</h3>
                  <ul className="mt-3 list-disc space-y-1.5 pl-4 text-xs text-[#64748B]">
                    {pathway.suggested_projects.map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                </Card>
              </div>
            </div>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
