import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Compass } from "lucide-react";
import { catalogueApi } from "../../services/api";
import type { CareerPathwaySummary } from "../../types";
import { Navbar } from "../../components/layout/Navbar";
import { Footer } from "../../components/layout/Footer";
import { Card } from "../../components/ui/Card";
import { LoadingSkeleton } from "../../components/ui/LoadingSkeleton";

export function CareerPathsPage() {
  const [pathways, setPathways] = useState<CareerPathwaySummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = "Career Pathways | NexaFlow AI";
    catalogueApi
      .getCareerPathways()
      .then(setPathways)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#4F46E5]">
            Structured Learning Roadmaps
          </p>
          <h1 className="mt-1 text-3xl font-bold text-[#111827]">Career Pathways</h1>
          <p className="mt-2 text-sm text-[#64748B]">
            Follow step-by-step demonstration learning sequences that connect foundational skills to
            practical projects.
          </p>
        </div>

        {loading ? (
          <div className="mt-8">
            <LoadingSkeleton rows={5} />
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {pathways.map((p) => (
              <Card key={p.id} className="flex flex-col justify-between p-6">
                <div>
                  <div className="flex items-center justify-between">
                    <Compass className="h-5 w-5 text-[#4F46E5]" />
                    <span className="text-xs font-semibold text-[#64748B]">
                      {p.step_count} steps
                    </span>
                  </div>
                  <h2 className="mt-3 text-lg font-bold text-[#111827]">{p.title}</h2>
                  <p className="mt-2 text-xs leading-relaxed text-[#64748B]">{p.description}</p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {p.required_skills.slice(0, 4).map((s) => (
                      <span
                        key={s}
                        className="rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#111827]"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
                <Link
                  to={`/career-pathways/${p.slug}`}
                  className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#4F46E5] hover:underline"
                >
                  Explore Roadmap <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Card>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
