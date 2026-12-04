import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  Scale,
  X,
} from "lucide-react";
import { catalogueApi } from "../../services/api";
import type { CourseDetail } from "../../types";
import { useAssistant } from "../../context/AssistantContext";
import { useCompare } from "../../context/CompareContext";
import { Navbar } from "../../components/layout/Navbar";
import { Footer } from "../../components/layout/Footer";
import { CourseCard } from "../../components/catalogue/CourseCard";
import { LeadForm } from "../../components/leads/LeadForm";
import { Badge } from "../../components/ui/Badge";
import { Card } from "../../components/ui/Card";
import { LoadingSkeleton } from "../../components/ui/LoadingSkeleton";

export function CourseDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { askAi, setPageContext } = useAssistant();
  const { addCourse, removeCourse, isSelected } = useCompare();

  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [openModuleId, setOpenModuleId] = useState<number | null>(null);
  const [enquiryOpen, setEnquiryOpen] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setNotFound(false);
    catalogueApi
      .getCourseDetail(slug)
      .then((res) => {
        setCourse(res);
        document.title = `${res.title} | NexaFlow AI`;
        setPageContext({
          page_type: "course_detail",
          entity_slug: res.slug,
          entity_title: res.title,
        });
        if (res.modules.length > 0) setOpenModuleId(res.modules[0].id);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug, setPageContext]);

  const compared = course ? isSelected(course.id) : false;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />

      <main className="flex-1">
        {loading ? (
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
            <LoadingSkeleton rows={8} />
          </div>
        ) : notFound || !course ? (
          <div className="mx-auto max-w-2xl px-4 py-20 text-center">
            <h1 className="text-2xl font-bold text-[#111827]">Course Not Found</h1>
            <p className="mt-2 text-sm text-[#64748B]">
              This demonstration course may have been archived or moved.
            </p>
            <Link
              to="/courses"
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#4F46E5] px-5 py-2.5 text-sm font-semibold text-white"
            >
              Browse All Courses
            </Link>
          </div>
        ) : (
          <>
            {/* Course Header Banner */}
            <section className="border-b border-[#E2E8F0] bg-[#0F172A] text-white">
              <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                <Link
                  to="/courses"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Course Catalogue
                </Link>

                <div className="mt-5 grid gap-8 lg:grid-cols-12">
                  <div className="lg:col-span-8">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/categories/${course.category_slug}`}
                        className="rounded-md bg-slate-800 px-2.5 py-1 text-xs font-semibold text-[#14B8A6]"
                      >
                        {course.category_name}
                      </Link>
                      <Badge variant="indigo">{course.difficulty}</Badge>
                      <span className="text-xs text-slate-300">
                        NexaFlow Learning • Demonstration Curriculum
                      </span>
                    </div>
                    <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                      {course.title}
                    </h1>
                    <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
                      {course.description}
                    </p>

                    <div className="mt-6 flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => setEnquiryOpen(true)}
                        className="rounded-lg bg-[#4F46E5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4338CA] cursor-pointer"
                      >
                        Enquire About This Course
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          askAi(`Tell me more about ${course.title} and who it is suitable for.`, {
                            page_type: "course_detail",
                            entity_slug: course.slug,
                            entity_title: course.title,
                          })
                        }
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 cursor-pointer"
                      >
                        <Bot className="h-4 w-4 text-[#14B8A6]" />
                        Ask AI About This Course
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          compared ? removeCourse(course.id) : addCourse(course)
                        }
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-transparent px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
                      >
                        {compared ? <Check className="h-4 w-4 text-[#14B8A6]" /> : <Scale className="h-4 w-4" />}
                        {compared ? "Added to Compare" : "Add to Compare"}
                      </button>
                    </div>
                  </div>

                  <div className="lg:col-span-4">
                    <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 text-xs space-y-3">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Program Type</span>
                        <span className="font-semibold">{course.program_type}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Format</span>
                        <span className="font-semibold">{course.learning_format}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Languages</span>
                        <span className="font-semibold">{course.languages.join(", ")}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Duration &amp; Fees</span>
                        <span className="font-semibold text-[#14B8A6]">
                          {course.duration_label || "Shared upon enquiry"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Course Content */}
            <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8">
              <div className="space-y-8 lg:col-span-8">
                {/* What You Will Learn */}
                {course.learning_outcomes.length > 0 && (
                  <Card className="p-6">
                    <h2 className="text-lg font-bold text-[#111827]">What You Will Learn</h2>
                    <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                      {course.learning_outcomes.map((o, i) => (
                        <li key={i} className="flex items-start gap-2.5 text-xs text-[#111827]">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
                          <span>{o}</span>
                        </li>
                      ))}
                    </ul>
                  </Card>
                )}

                {/* Skills */}
                {course.skills.length > 0 && (
                  <Card className="p-6">
                    <h2 className="text-lg font-bold text-[#111827]">Skills You Will Gain</h2>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {course.skills.map((s) => (
                        <span
                          key={s}
                          className="rounded-lg border border-[#E2E8F0] bg-[#EEF2FF] px-3 py-1 text-xs font-semibold text-[#4F46E5]"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </Card>
                )}

                {/* Expandable Curriculum */}
                <Card className="p-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-[#111827]">
                      Sample Curriculum Modules
                    </h2>
                    <span className="text-xs text-[#64748B]">
                      {course.modules.length} modules (Demonstration)
                    </span>
                  </div>
                  <div className="mt-4 space-y-3">
                    {course.modules.map((mod) => {
                      const open = openModuleId === mod.id;
                      return (
                        <div
                          key={mod.id}
                          className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]"
                        >
                          <button
                            type="button"
                            onClick={() => setOpenModuleId(open ? null : mod.id)}
                            aria-expanded={open}
                            className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold text-[#111827] cursor-pointer"
                          >
                            <span>
                              Module {mod.order_index}: {mod.title}
                            </span>
                            <ChevronDown
                              className={`h-4 w-4 text-[#64748B] transition-transform ${
                                open ? "rotate-180" : ""
                              }`}
                            />
                          </button>
                          {open && (
                            <div className="border-t border-[#E2E8F0] bg-white px-4 py-3 text-xs text-[#64748B]">
                              <p>{mod.description}</p>
                              {mod.topics.length > 0 && (
                                <div className="mt-2 flex flex-wrap gap-1.5">
                                  {mod.topics.map((t) => (
                                    <span
                                      key={t}
                                      className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-[#111827]"
                                    >
                                      {t}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </Card>

                {/* Prerequisites & Projects */}
                <div className="grid gap-6 sm:grid-cols-2">
                  <Card className="p-6">
                    <h3 className="text-sm font-bold text-[#111827]">Prerequisites</h3>
                    <ul className="mt-3 list-disc space-y-1.5 pl-4 text-xs text-[#64748B]">
                      {course.prerequisites.map((p, i) => (
                        <li key={i}>{p}</li>
                      ))}
                    </ul>
                  </Card>
                  <Card className="p-6">
                    <h3 className="text-sm font-bold text-[#111827]">Practical Projects</h3>
                    <ul className="mt-3 list-disc space-y-1.5 pl-4 text-xs text-[#64748B]">
                      {course.practical_projects.map((p, i) => (
                        <li key={i}>{p}</li>
                      ))}
                    </ul>
                  </Card>
                </div>
              </div>

              {/* Right Sidebar */}
              <div className="space-y-6 lg:col-span-4">
                <Card className="p-6">
                  <h3 className="text-sm font-bold text-[#111827]">Suitable Audience</h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#64748B]">
                    {course.suitable_audience}
                  </p>
                  <button
                    type="button"
                    onClick={() => setEnquiryOpen(true)}
                    className="mt-4 w-full rounded-lg bg-[#4F46E5] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#4338CA] cursor-pointer"
                  >
                    Enquire About This Course
                  </button>
                </Card>

                {course.related_pathways.length > 0 && (
                  <Card className="p-6">
                    <h3 className="text-sm font-bold text-[#111827]">Related Career Pathways</h3>
                    <ul className="mt-3 space-y-2">
                      {course.related_pathways.map((p) => (
                        <li key={p.id}>
                          <Link
                            to={`/career-pathways/${p.slug}`}
                            className="block rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs font-semibold text-[#111827] hover:border-[#4F46E5] hover:text-[#4F46E5]"
                          >
                            {p.title} &rarr;
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </Card>
                )}
              </div>
            </div>

            {course.related_courses.length > 0 && (
              <section className="border-t border-[#E2E8F0] bg-white py-12">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  <h2 className="text-xl font-bold text-[#111827]">Related Courses</h2>
                  <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {course.related_courses.map((rc) => (
                      <CourseCard key={rc.id} course={rc} />
                    ))}
                  </div>
                </div>
              </section>
            )}
          </>
        )}
      </main>

      <Footer />

      {enquiryOpen && course && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <div>
                <h2 className="text-lg font-bold text-[#111827]">Course Enquiry</h2>
                <p className="text-xs text-[#64748B]">{course.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setEnquiryOpen(false)}
                className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <LeadForm
              preselectedService={course.title}
              source="Course Page"
              enquiryType="course"
              entityType="course"
              entityId={course.id}
            />
          </div>
        </div>
      )}
    </div>
  );
}
