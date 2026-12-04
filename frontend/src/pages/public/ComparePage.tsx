import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import { Loader2, Scale, Sparkles, X } from "lucide-react";
import { catalogueApi } from "../../services/api";
import type { CourseDetail } from "../../types";
import { useCompare } from "../../context/CompareContext";
import { Navbar } from "../../components/layout/Navbar";
import { Footer } from "../../components/layout/Footer";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";

export function ComparePage() {
  const { items, removeCourse, clear } = useCompare();
  const [details, setDetails] = useState<CourseDetail[]>([]);
  const [aiComparison, setAiComparison] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    document.title = "Compare Courses | NexaFlow AI";
    if (items.length < 2) {
      setDetails([]);
      setAiComparison(null);
      return;
    }
    setLoading(true);
    catalogueApi
      .compareCourses(
        items.map((i) => i.id),
        false
      )
      .then((res) => setDetails(res.courses))
      .catch(() => setDetails([]))
      .finally(() => setLoading(false));
  }, [items]);

  const handleAiCompare = async () => {
    if (items.length < 2 || aiLoading) return;
    setAiLoading(true);
    try {
      const res = await catalogueApi.compareCourses(
        items.map((i) => i.id),
        true
      );
      setAiComparison(
        res.ai_comparison ||
          "AI comparison is temporarily unavailable. Review the side-by-side table below."
      );
    } catch {
      setAiComparison("Unable to generate AI comparison right now.");
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] pb-5">
          <div>
            <h1 className="text-2xl font-bold text-[#111827]">Course Comparison</h1>
            <p className="mt-1 text-xs text-[#64748B]">
              Compare up to 3 published demonstration courses side-by-side.
            </p>
          </div>
          {items.length >= 2 && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void handleAiCompare()}
                disabled={aiLoading}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4338CA] disabled:opacity-50 cursor-pointer"
              >
                {aiLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                Explain Differences with AI
              </button>
              <button
                type="button"
                onClick={clear}
                className="rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-[#111827] cursor-pointer"
              >
                Clear All
              </button>
            </div>
          )}
        </div>

        {items.length < 2 ? (
          <div className="mt-8">
            <EmptyState
              icon={<Scale className="h-8 w-8" />}
              title={`Select ${2 - items.length} more ${2 - items.length === 1 ? "course" : "courses"} to compare`}
              description="Browse the course catalogue and click Compare on any 2 or 3 courses."
              action={
                <Link
                  to="/courses"
                  className="rounded-lg bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white"
                >
                  Browse Courses
                </Link>
              }
            />
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            {aiComparison && (
              <Card className="border-indigo-200 bg-[#EEF2FF]/60 p-5">
                <h2 className="flex items-center gap-1.5 text-sm font-bold text-[#4F46E5]">
                  <Sparkles className="h-4 w-4" /> AI-Assisted Comparison
                </h2>
                <div className="prose prose-sm mt-2 max-w-none text-xs text-[#111827]">
                  <ReactMarkdown>{aiComparison}</ReactMarkdown>
                </div>
              </Card>
            )}

            {loading ? (
              <div className="py-12 text-center text-sm text-[#64748B]">Loading comparison...</div>
            ) : (
              <Card className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[#E2E8F0] text-left text-xs">
                  <thead className="bg-[#F8FAFC]">
                    <tr>
                      <th className="w-40 px-4 py-3 font-semibold text-[#64748B]">Attribute</th>
                      {details.map((c) => (
                        <th key={c.id} className="px-4 py-3">
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              to={`/courses/${c.slug}`}
                              className="text-sm font-bold text-[#4F46E5] hover:underline"
                            >
                              {c.title}
                            </Link>
                            <button
                              type="button"
                              onClick={() => removeCourse(c.id)}
                              className="rounded p-1 text-[#64748B] hover:bg-slate-200 cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] bg-white">
                    <tr>
                      <td className="px-4 py-3 font-semibold text-[#64748B]">Category</td>
                      {details.map((c) => (
                        <td key={c.id} className="px-4 py-3">{c.category_name}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-semibold text-[#64748B]">Difficulty</td>
                      {details.map((c) => (
                        <td key={c.id} className="px-4 py-3 font-semibold">{c.difficulty}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-semibold text-[#64748B]">Format</td>
                      {details.map((c) => (
                        <td key={c.id} className="px-4 py-3">{c.learning_format}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-semibold text-[#64748B]">Duration</td>
                      {details.map((c) => (
                        <td key={c.id} className="px-4 py-3">
                          {c.duration_label || "Shared upon enquiry"}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-semibold text-[#64748B]">Skills</td>
                      {details.map((c) => (
                        <td key={c.id} className="px-4 py-3">{c.skills.join(", ")}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-semibold text-[#64748B]">Prerequisites</td>
                      {details.map((c) => (
                        <td key={c.id} className="px-4 py-3">{c.prerequisites.join("; ")}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-semibold text-[#64748B]">Modules</td>
                      {details.map((c) => (
                        <td key={c.id} className="px-4 py-3">{c.modules.length} modules</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-semibold text-[#64748B]">Suitable Audience</td>
                      {details.map((c) => (
                        <td key={c.id} className="px-4 py-3">{c.suitable_audience}</td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </Card>
            )}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
