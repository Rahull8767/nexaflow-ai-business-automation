import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, Sparkles } from "lucide-react";
import { catalogueApi } from "../../services/api";
import type { GlobalSearchResponse } from "../../types";
import { Navbar } from "../../components/layout/Navbar";
import { Footer } from "../../components/layout/Footer";
import { CourseCard } from "../../components/catalogue/CourseCard";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { LoadingSkeleton } from "../../components/ui/LoadingSkeleton";

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get("q") || "";
  const [data, setData] = useState<GlobalSearchResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = q ? `Search: ${q} | NexaFlow AI` : "Search | NexaFlow AI";
    setLoading(true);
    catalogueApi
      .search(q)
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [q]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 border-b border-[#E2E8F0] pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#111827]">
              {q ? `Search results for "${q}"` : "Search Catalogue"}
            </h1>
            {data && (
              <p className="mt-1 text-xs text-[#64748B]">
                Found {data.total} matching {data.total === 1 ? "result" : "results"}
              </p>
            )}
          </div>
          {q && (
            <button
              type="button"
              onClick={() => setSearchParams({})}
              className="rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-[#111827] cursor-pointer"
            >
              Clear Search
            </button>
          )}
        </div>

        {data?.interpreted_hint && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-indigo-200 bg-[#EEF2FF] px-4 py-3 text-xs font-medium text-[#4F46E5]">
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>{data.interpreted_hint}</span>
          </div>
        )}

        {loading ? (
          <div className="mt-6">
            <LoadingSkeleton rows={6} />
          </div>
        ) : !data || data.total === 0 ? (
          <div className="mt-8">
            <EmptyState
              icon={<Search className="h-8 w-8" />}
              title="No matching courses or services found"
              description="Try searching for Python, AI, React, IoT, or browse the complete catalogue."
              action={
                <Link
                  to="/courses"
                  className="rounded-lg bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white"
                >
                  Browse All Courses
                </Link>
              }
            />
          </div>
        ) : (
          <div className="mt-8 space-y-10">
            {data.courses.length > 0 && (
              <section>
                <h2 className="text-lg font-bold text-[#111827]">
                  Courses ({data.courses.length})
                </h2>
                <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {data.courses.map((c) => (
                    <CourseCard key={c.id} course={c} />
                  ))}
                </div>
              </section>
            )}

            {data.pathways.length > 0 && (
              <section>
                <h2 className="text-lg font-bold text-[#111827]">
                  Career Pathways ({data.pathways.length})
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {data.pathways.map((p) => (
                    <Link key={p.id} to={`/career-pathways/${p.slug}`}>
                      <Card className="p-5 hover:shadow-sm">
                        <h3 className="text-sm font-bold text-[#111827]">{p.title}</h3>
                        <p className="mt-1 line-clamp-2 text-xs text-[#64748B]">{p.description}</p>
                      </Card>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {data.internships.length > 0 && (
              <section>
                <h2 className="text-lg font-bold text-[#111827]">
                  Internship Tracks ({data.internships.length})
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {data.internships.map((i) => (
                    <Link key={i.id} to={`/internships/${i.slug}`}>
                      <Card className="p-5 hover:shadow-sm">
                        <h3 className="text-sm font-bold text-[#111827]">{i.title}</h3>
                        <p className="mt-1 line-clamp-2 text-xs text-[#64748B]">{i.description}</p>
                      </Card>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {data.business_services.length > 0 && (
              <section>
                <h2 className="text-lg font-bold text-[#111827]">
                  Business Solutions ({data.business_services.length})
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {data.business_services.map((b) => (
                    <Link key={b.id} to={`/business/${b.slug}`}>
                      <Card className="p-5 hover:shadow-sm">
                        <h3 className="text-sm font-bold text-[#111827]">{b.title}</h3>
                        <p className="mt-1 line-clamp-2 text-xs text-[#64748B]">{b.summary}</p>
                      </Card>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
