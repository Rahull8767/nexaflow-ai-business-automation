import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, GraduationCap, Info } from "lucide-react";
import { catalogueApi } from "../../services/api";
import type { InternshipTrack } from "../../types";
import { Navbar } from "../../components/layout/Navbar";
import { Footer } from "../../components/layout/Footer";
import { Card } from "../../components/ui/Card";
import { LoadingSkeleton } from "../../components/ui/LoadingSkeleton";

export function InternshipsPage() {
  const [tracks, setTracks] = useState<InternshipTrack[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = "Demonstration Internship Tracks | NexaFlow AI";
    catalogueApi
      .getInternships()
      .then(setTracks)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#4F46E5]">
            Project-Based Tracks
          </p>
          <h1 className="mt-1 text-3xl font-bold text-[#111827]">
            Demonstration Internship Tracks
          </h1>
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-indigo-200 bg-[#EEF2FF] p-3.5 text-xs text-[#4F46E5]">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              These tracks are configurable demonstration profiles showing how NexaFlow AI handles
              internship discovery and enquiry routing. They do not represent confirmed active
              vacancies or guaranteed stipends.
            </span>
          </div>
        </div>

        {loading ? (
          <div className="mt-8">
            <LoadingSkeleton rows={5} />
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {tracks.map((t) => (
              <Card key={t.id} className="flex flex-col justify-between p-6">
                <div>
                  <div className="flex items-center justify-between">
                    <GraduationCap className="h-5 w-5 text-[#4F46E5]" />
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-[#64748B]">
                      Demonstration Track
                    </span>
                  </div>
                  <h2 className="mt-3 text-lg font-bold text-[#111827]">{t.title}</h2>
                  <p className="mt-2 text-xs leading-relaxed text-[#64748B]">{t.description}</p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {t.required_skills.map((s) => (
                      <span
                        key={s}
                        className="rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
                <Link
                  to={`/internships/${t.slug}`}
                  className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#4F46E5] hover:underline"
                >
                  View Track &amp; Enquire <ArrowRight className="h-3.5 w-3.5" />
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
