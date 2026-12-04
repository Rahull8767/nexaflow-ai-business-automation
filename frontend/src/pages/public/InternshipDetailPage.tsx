import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, GraduationCap } from "lucide-react";
import { catalogueApi } from "../../services/api";
import type { InternshipTrack } from "../../types";
import { Navbar } from "../../components/layout/Navbar";
import { Footer } from "../../components/layout/Footer";
import { LeadForm } from "../../components/leads/LeadForm";
import { Card } from "../../components/ui/Card";
import { LoadingSkeleton } from "../../components/ui/LoadingSkeleton";

export function InternshipDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [track, setTrack] = useState<InternshipTrack | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    catalogueApi
      .getInternshipDetail(slug)
      .then((res) => {
        setTrack(res);
        document.title = `${res.title} | NexaFlow AI`;
      })
      .catch(() => setTrack(null))
      .finally(() => setLoading(false));
  }, [slug]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        {loading ? (
          <LoadingSkeleton rows={6} />
        ) : !track ? (
          <div className="py-16 text-center">
            <h1 className="text-2xl font-bold">Internship Track Not Found</h1>
            <Link to="/internships" className="mt-3 inline-block text-sm font-semibold text-[#4F46E5]">
              &larr; Back to Internships
            </Link>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <Link
                to="/internships"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#111827]"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back to Internship Tracks
              </Link>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#4F46E5]">
                <GraduationCap className="h-4 w-4" /> Demonstration Internship Track
              </div>
              <h1 className="text-3xl font-bold text-[#111827]">{track.title}</h1>
              <p className="text-sm leading-relaxed text-[#64748B]">{track.description}</p>

              <Card className="p-6">
                <h2 className="text-sm font-bold text-[#111827]">Learning Objectives</h2>
                <ul className="mt-3 space-y-2">
                  {track.learning_objectives.map((o, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-[#111827]">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
                      <span>{o}</span>
                    </li>
                  ))}
                </ul>
              </Card>

              <Card className="p-6">
                <h2 className="text-sm font-bold text-[#111827]">Expected Project Work</h2>
                <p className="mt-2 text-xs leading-relaxed text-[#64748B]">{track.project_work}</p>
                {track.selection_info && (
                  <p className="mt-3 rounded-lg bg-[#F8FAFC] p-3 text-xs text-[#64748B] border border-[#E2E8F0]">
                    {track.selection_info}
                  </p>
                )}
              </Card>
            </div>

            <div className="lg:col-span-5">
              <Card className="p-6">
                <h2 className="text-lg font-bold text-[#111827]">Submit Internship Enquiry</h2>
                <p className="mt-1 mb-4 text-xs text-[#64748B]">
                  Your enquiry enters our automated qualification and tracking workflow.
                </p>
                <LeadForm
                  preselectedService={track.title}
                  source="Internship Page"
                  enquiryType="internship"
                  entityType="internship"
                  entityId={track.id}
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
