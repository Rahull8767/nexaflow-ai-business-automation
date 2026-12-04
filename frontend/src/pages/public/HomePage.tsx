import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  Bot,
  Briefcase,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Code2,
  Compass,
  Cpu,
  Database,
  GraduationCap,
  Layers,
  Pause,
  Play,
  Sparkles,
  Terminal,
  Workflow,
} from "lucide-react";
import { catalogueApi } from "../../services/api";
import type {
  BusinessServiceItem,
  CareerPathwaySummary,
  CategoryItem,
  CourseListItem,
  FAQItem,
  InternshipTrack,
} from "../../types";
import { useAssistant } from "../../context/AssistantContext";
import { Navbar } from "../../components/layout/Navbar";
import { Footer } from "../../components/layout/Footer";
import { CourseCard } from "../../components/catalogue/CourseCard";
import { Card } from "../../components/ui/Card";

const CATEGORY_ICON: Record<string, typeof Layers> = {
  Sparkles,
  Terminal,
  Code2,
  Cpu,
  Database,
  Workflow,
};

const HERO_SLIDES = [
  {
    badge: "Learning & Career Development",
    title: "Structured Tech Courses & Roadmaps",
    caption:
      "Explore demonstration courses in AI, Python, Full-Stack Web, Data, and Industrial IoT.",
    ctaLabel: "Browse Courses",
    ctaHref: "/courses",
  },
  {
    badge: "Demonstration Internship Tracks",
    title: "Project-Focused Career Tracks",
    caption:
      "Review sample internship tracks in AI/LLM Engineering, Full-Stack, and Automation.",
    ctaLabel: "View Internships",
    ctaHref: "/internships",
  },
  {
    badge: "Business Automation Solutions",
    title: "AI Assistants & Lead Workflows",
    caption:
      "See how NexaFlow AI qualifies enquiries, scores leads, and logs workflow steps.",
    ctaLabel: "Explore Business Solutions",
    ctaHref: "/business",
  },
];

export function HomePage() {
  const { askAi, setPageContext } = useAssistant();

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [featuredCourses, setFeaturedCourses] = useState<CourseListItem[]>([]);
  const [aiTechCourses, setAiTechCourses] = useState<CourseListItem[]>([]);
  const [pathways, setPathways] = useState<CareerPathwaySummary[]>([]);
  const [internships, setInternships] = useState<InternshipTrack[]>([]);
  const [businessServices, setBusinessServices] = useState<BusinessServiceItem[]>([]);
  const [faqs, setFaqs] = useState<FAQItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [slideIdx, setSlideIdx] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(false);
  const [openFaqId, setOpenFaqId] = useState<number | null>(null);

  useEffect(() => {
    document.title = "NexaFlow AI — Learn Today. Lead Tomorrow.";
    setPageContext({ page_type: "home" });
  }, [setPageContext]);

  useEffect(() => {
    let mounted = true;
    Promise.allSettled([
      catalogueApi.getCategories(),
      catalogueApi.getCourses({ featured: true, page_size: 6 }),
      catalogueApi.getCourses({ category: "artificial-intelligence", page_size: 4 }),
      catalogueApi.getCareerPathways(),
      catalogueApi.getInternships(),
      catalogueApi.getBusinessServices(),
      catalogueApi.getFaqs(),
    ])
      .then(([cats, feat, ai, paths, ints, biz, faqRes]) => {
        if (!mounted) return;
        if (cats.status === "fulfilled") setCategories(cats.value);
        if (feat.status === "fulfilled") setFeaturedCourses(feat.value.items);
        if (ai.status === "fulfilled") setAiTechCourses(ai.value.items);
        if (paths.status === "fulfilled") setPathways(paths.value);
        if (ints.status === "fulfilled") setInternships(ints.value);
        if (biz.status === "fulfilled") setBusinessServices(biz.value);
        if (faqRes.status === "fulfilled") setFaqs(faqRes.value);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (carouselPaused) return;
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [carouselPaused]);

  const featuredIds = new Set(featuredCourses.map((c) => c.id));
  const nonDuplicateAiCourses = aiTechCourses.filter((c) => !featuredIds.has(c.id));
  const aiDisplayCourses =
    nonDuplicateAiCourses.length > 0 ? nonDuplicateAiCourses : aiTechCourses.slice(0, 3);

  const activeSlide = HERO_SLIDES[slideIdx];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#111827]">
      <Navbar />

      <main className="flex-1">
        {/* Hero Split Section */}
        <section className="border-b border-[#E2E8F0] bg-white">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
            <div className="grid items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-[#EEF2FF] px-3 py-1 text-xs font-semibold text-[#4F46E5]">
                  <Sparkles className="h-3.5 w-3.5" />
                  AI-Powered Learning &amp; Career Guidance
                </span>
                <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#0F172A] sm:text-5xl lg:leading-[1.1]">
                  Learn today. Lead tomorrow.
                </h1>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-[#64748B] sm:text-lg">
                  Discover practical courses, build in-demand skills and find your next opportunity
                  with intelligent AI-powered guidance.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <Link
                    to="/courses"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#4F46E5] px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#4338CA]"
                  >
                    Explore Courses
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() =>
                      askAi("Help me find a suitable learning path based on my goals.", {
                        page_type: "home",
                      })
                    }
                    className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-5 py-3 text-sm font-semibold text-[#111827] transition-colors hover:bg-[#F8FAFC] cursor-pointer"
                  >
                    Find Your Learning Path
                  </button>
                </div>
              </div>

              {/* Right Column: Compact Educational Illustration + Interactive Carousel */}
              <div className="lg:col-span-6">
                <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="rounded-md bg-[#EEF2FF] px-2.5 py-1 text-[11px] font-semibold text-[#4F46E5]">
                      {activeSlide.badge}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setSlideIdx((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
                        }
                        aria-label="Previous highlight"
                        className="rounded-md border border-[#E2E8F0] bg-white p-1.5 text-[#64748B] hover:text-[#111827] cursor-pointer"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setCarouselPaused((p) => !p)}
                        aria-label={carouselPaused ? "Resume carousel" : "Pause carousel"}
                        className="rounded-md border border-[#E2E8F0] bg-white p-1.5 text-[#64748B] hover:text-[#111827] cursor-pointer"
                      >
                        {carouselPaused ? (
                          <Play className="h-3.5 w-3.5" />
                        ) : (
                          <Pause className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length)}
                        aria-label="Next highlight"
                        className="rounded-md border border-[#E2E8F0] bg-white p-1.5 text-[#64748B] hover:text-[#111827] cursor-pointer"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Original Educational Vector Graphic */}
                  <div className="my-5 flex items-center justify-center rounded-xl border border-[#E2E8F0] bg-white p-5">
                    <svg
                      viewBox="0 0 420 150"
                      className="h-32 w-full max-w-md"
                      aria-hidden="true"
                    >
                      <rect x="10" y="18" width="120" height="114" rx="10" fill="#EEF2FF" stroke="#4F46E5" strokeWidth="1.5" />
                      <rect x="24" y="34" width="60" height="10" rx="4" fill="#4F46E5" />
                      <rect x="24" y="54" width="90" height="7" rx="3" fill="#94A3B8" />
                      <rect x="24" y="68" width="76" height="7" rx="3" fill="#CBD5E1" />
                      <rect x="24" y="96" width="84" height="22" rx="6" fill="#FFFFFF" stroke="#E2E8F0" />

                      <path d="M 135 75 L 165 75" stroke="#14B8A6" strokeWidth="2.5" strokeDasharray="4 3" />

                      <rect x="170" y="12" width="110" height="126" rx="10" fill="#0F172A" />
                      <circle cx="225" cy="48" r="18" fill="#1E293B" stroke="#14B8A6" strokeWidth="2" />
                      <rect x="190" y="80" width="70" height="8" rx="4" fill="#FFFFFF" />
                      <rect x="198" y="96" width="54" height="6" rx="3" fill="#64748B" />
                      <rect x="192" y="112" width="66" height="14" rx="5" fill="#4F46E5" />

                      <path d="M 285 75 L 315 75" stroke="#4F46E5" strokeWidth="2.5" strokeDasharray="4 3" />

                      <rect x="320" y="24" width="90" height="102" rx="10" fill="#F0FDFA" stroke="#14B8A6" strokeWidth="1.5" />
                      <rect x="334" y="42" width="62" height="10" rx="4" fill="#14B8A6" />
                      <rect x="334" y="62" width="54" height="7" rx="3" fill="#64748B" />
                      <rect x="334" y="76" width="46" height="7" rx="3" fill="#94A3B8" />
                      <rect x="334" y="96" width="62" height="16" rx="5" fill="#0F172A" />
                    </svg>
                  </div>

                  <h2 className="text-lg font-bold text-[#111827]">{activeSlide.title}</h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                    {activeSlide.caption}
                  </p>
                  <div className="mt-4 flex items-center justify-between">
                    <Link
                      to={activeSlide.ctaHref}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#4F46E5] hover:underline"
                    >
                      {activeSlide.ctaLabel}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <div className="flex gap-1.5">
                      {HERO_SLIDES.map((s, idx) => (
                        <button
                          key={s.badge}
                          type="button"
                          onClick={() => setSlideIdx(idx)}
                          aria-label={`Go to slide ${idx + 1}`}
                          className={`h-2 rounded-full transition-all cursor-pointer ${
                            idx === slideIdx ? "w-5 bg-[#4F46E5]" : "w-2 bg-slate-300"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Category Discovery */}
        <section className="py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-[#111827]">Explore by Category</h2>
                <p className="mt-1 text-sm text-[#64748B]">
                  Browse demonstration programs organized by technical domain.
                </p>
              </div>
              <Link
                to="/courses"
                className="text-xs font-semibold text-[#4F46E5] hover:underline shrink-0"
              >
                View All Courses &rarr;
              </Link>
            </div>

            {loading ? (
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-28 animate-pulse rounded-xl bg-white border border-[#E2E8F0]" />
                ))}
              </div>
            ) : (
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((cat) => {
                  const Icon = CATEGORY_ICON[cat.icon] || Layers;
                  return (
                    <Link
                      key={cat.id}
                      to={`/categories/${cat.slug}`}
                      className="flex items-start gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5 transition-shadow hover:shadow-sm"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#4F46E5]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-bold text-[#111827]">{cat.name}</h3>
                          <span className="rounded-full bg-[#F8FAFC] border border-[#E2E8F0] px-2 py-0.5 text-[10px] font-semibold text-[#64748B]">
                            {cat.course_count} {cat.course_count === 1 ? "course" : "courses"}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs text-[#64748B]">{cat.description}</p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Featured Programs */}
        <section className="border-y border-[#E2E8F0] bg-white py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#4F46E5]">
                  Featured Demonstration Catalogue
                </p>
                <h2 className="mt-1 text-2xl font-bold text-[#111827]">Featured Programs</h2>
              </div>
              <Link
                to="/courses"
                className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-3.5 py-2 text-xs font-semibold text-[#111827] hover:bg-[#F8FAFC]"
              >
                View All Courses
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featuredCourses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          </div>
        </section>

        {/* AI & Technology Programs */}
        {aiDisplayCourses.length > 0 && (
          <section className="py-14">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#14B8A6]">
                    Artificial Intelligence Track
                  </p>
                  <h2 className="mt-1 text-2xl font-bold text-[#111827]">
                    AI, LLM &amp; Prompt Engineering
                  </h2>
                </div>
                <Link
                  to="/categories/artificial-intelligence"
                  className="text-xs font-semibold text-[#4F46E5] hover:underline"
                >
                  Explore AI Track &rarr;
                </Link>
              </div>
              <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {aiDisplayCourses.slice(0, 3).map((course) => (
                  <CourseCard key={course.id} course={course} />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Career Pathways */}
        <section className="border-y border-[#E2E8F0] bg-white py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#4F46E5]">
                  Guided Roadmaps
                </p>
                <h2 className="mt-1 text-2xl font-bold text-[#111827]">Explore Career Pathways</h2>
              </div>
              <Link
                to="/career-pathways"
                className="text-xs font-semibold text-[#4F46E5] hover:underline"
              >
                All Career Paths &rarr;
              </Link>
            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {pathways.map((p) => (
                <Link
                  key={p.id}
                  to={`/career-pathways/${p.slug}`}
                  className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 transition-shadow hover:shadow-sm"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <Compass className="h-5 w-5 text-[#4F46E5]" />
                      <span className="text-[11px] font-semibold text-[#64748B]">
                        {p.step_count} steps
                      </span>
                    </div>
                    <h3 className="mt-3 text-base font-bold text-[#111827]">{p.title}</h3>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#64748B]">
                      {p.description}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#4F46E5]">
                    View Learning Roadmap <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* AI Career Counselling Banner */}
        <section className="bg-[#0F172A] py-14 text-white">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:px-6 lg:flex-row lg:items-center lg:px-8">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-slate-800 px-3 py-1 text-xs font-semibold text-[#14B8A6]">
                <Bot className="h-3.5 w-3.5" />
                Gemini-Powered Career Guidance
              </div>
              <h2 className="mt-3 text-2xl font-bold sm:text-3xl">
                Not sure which course or pathway fits your background?
              </h2>
              <p className="mt-2 text-sm text-slate-300">
                Chat with our AI Career Counsellor to get grounded course recommendations, compare
                programs, or connect with our team.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/ai-assistant"
                className="inline-flex items-center gap-2 rounded-lg bg-[#4F46E5] px-5 py-3 text-sm font-semibold text-white hover:bg-[#4338CA]"
              >
                Open Full AI Counsellor
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() =>
                  askAi("I am a beginner. Which course should I start with?", {
                    page_type: "home",
                  })
                }
                className="rounded-lg border border-slate-700 bg-slate-800 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-700 cursor-pointer"
              >
                Quick Chat
              </button>
            </div>
          </div>
        </section>

        {/* Internships & Business Solutions Split */}
        <section className="py-14">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
            <Card className="p-6">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#4F46E5]">
                  <GraduationCap className="h-4 w-4" />
                  Demonstration Internship Tracks
                </span>
                <Link to="/internships" className="text-xs font-semibold text-[#4F46E5] hover:underline">
                  View All &rarr;
                </Link>
              </div>
              <p className="mt-2 text-xs text-[#64748B]">
                Sample project-based tracks showcasing our internship enquiry workflow (not
                guaranteed active vacancies).
              </p>
              <ul className="mt-4 divide-y divide-[#E2E8F0]">
                {internships.slice(0, 4).map((track) => (
                  <li key={track.id} className="flex items-center justify-between py-2.5">
                    <Link
                      to={`/internships/${track.slug}`}
                      className="text-xs font-semibold text-[#111827] hover:text-[#4F46E5]"
                    >
                      {track.title}
                    </Link>
                    <Link
                      to={`/internships/${track.slug}`}
                      className="text-[11px] font-medium text-[#64748B] hover:text-[#4F46E5]"
                    >
                      Details &rarr;
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#14B8A6]">
                  <Briefcase className="h-4 w-4" />
                  NexaFlow for Businesses
                </span>
                <Link to="/business" className="text-xs font-semibold text-[#4F46E5] hover:underline">
                  Explore Solutions &rarr;
                </Link>
              </div>
              <p className="mt-2 text-xs text-[#64748B]">
                Automate enquiry capture, lead qualification, and workflow orchestration for your
                organization.
              </p>
              <ul className="mt-4 divide-y divide-[#E2E8F0]">
                {businessServices.slice(0, 4).map((svc) => (
                  <li key={svc.id} className="flex items-center justify-between py-2.5">
                    <Link
                      to={`/business/${svc.slug}`}
                      className="text-xs font-semibold text-[#111827] hover:text-[#4F46E5]"
                    >
                      {svc.title}
                    </Link>
                    <Link
                      to={`/business/${svc.slug}`}
                      className="text-[11px] font-medium text-[#64748B] hover:text-[#4F46E5]"
                    >
                      Request Consultation &rarr;
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </section>

        {/* Database-Configurable FAQs */}
        {faqs.length > 0 && (
          <section className="border-t border-[#E2E8F0] bg-white py-14">
            <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
              <div className="text-center">
                <BookOpen className="mx-auto h-6 w-6 text-[#4F46E5]" />
                <h2 className="mt-2 text-2xl font-bold text-[#111827]">
                  Frequently Asked Questions
                </h2>
              </div>
              <div className="mt-8 space-y-3">
                {faqs.map((faq) => {
                  const isOpen = openFaqId === faq.id;
                  return (
                    <div
                      key={faq.id}
                      className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                        aria-expanded={isOpen}
                        className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-[#111827] cursor-pointer"
                      >
                        <span>{faq.question}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-[#64748B] transition-transform ${
                            isOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="border-t border-[#E2E8F0] bg-white px-5 py-3.5 text-xs leading-relaxed text-[#64748B]">
                          {faq.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
