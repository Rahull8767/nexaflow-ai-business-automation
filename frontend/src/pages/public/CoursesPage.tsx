import { useCallback, useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { Filter, X } from "lucide-react";
import { catalogueApi } from "../../services/api";
import type { CategoryItem, CourseListItem } from "../../types";
import { useAssistant } from "../../context/AssistantContext";
import { Navbar } from "../../components/layout/Navbar";
import { Footer } from "../../components/layout/Footer";
import { CourseCard } from "../../components/catalogue/CourseCard";
import { EmptyState } from "../../components/ui/EmptyState";
import { LoadingSkeleton } from "../../components/ui/LoadingSkeleton";

const DIFFICULTIES = ["Beginner", "Intermediate", "Advanced"];
const PROGRAM_TYPES = ["Certificate Course", "Specialization Track", "Skill Workshop"];
const FORMATS = [
  "Instructor-Led & Hands-On",
  "Project-Based Cohort",
  "Self-Paced & Guided",
  "Hands-On Lab",
];

export function CoursesPage() {
  const { slug: categoryParam } = useParams<{ slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { setPageContext } = useAssistant();

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [courses, setCourses] = useState<CourseListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const selectedCategory = categoryParam || searchParams.get("category") || "";
  const selectedDifficulty = searchParams.get("difficulty") || "";
  const selectedSkill = searchParams.get("skill") || "";
  const selectedProgramType = searchParams.get("program_type") || "";
  const selectedFormat = searchParams.get("learning_format") || "";
  const sort = searchParams.get("sort") || "relevance";
  const page = Number(searchParams.get("page") || "1");

  useEffect(() => {
    document.title = selectedCategory
      ? `Courses: ${selectedCategory} | NexaFlow AI`
      : "Course Catalogue | NexaFlow AI";
    setPageContext({
      page_type: "courses_catalogue",
      entity_slug: selectedCategory || null,
    });
  }, [selectedCategory, setPageContext]);

  useEffect(() => {
    catalogueApi
      .getCategories()
      .then(setCategories)
      .catch(() => {});
  }, []);

  const loadCourses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await catalogueApi.getCourses({
        category: selectedCategory || undefined,
        difficulty: selectedDifficulty || undefined,
        skill: selectedSkill || undefined,
        program_type: selectedProgramType || undefined,
        learning_format: selectedFormat || undefined,
        sort,
        page,
        page_size: 9,
      });
      setCourses(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch {
      setCourses([]);
    } finally {
      setLoading(false);
    }
  }, [
    selectedCategory,
    selectedDifficulty,
    selectedSkill,
    selectedProgramType,
    selectedFormat,
    sort,
    page,
  ]);

  useEffect(() => {
    void loadCourses();
  }, [loadCourses]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    next.set("page", "1");
    setSearchParams(next);
  };

  const clearAll = () => {
    setSearchParams({});
  };

  const activeChips = [
    selectedCategory ? { key: "category", label: `Category: ${selectedCategory}` } : null,
    selectedDifficulty ? { key: "difficulty", label: `Level: ${selectedDifficulty}` } : null,
    selectedSkill ? { key: "skill", label: `Skill: ${selectedSkill}` } : null,
    selectedProgramType ? { key: "program_type", label: selectedProgramType } : null,
    selectedFormat ? { key: "learning_format", label: selectedFormat } : null,
  ].filter(Boolean) as { key: string; label: string }[];

  const filterSidebar = (
    <div className="space-y-5 rounded-xl border border-[#E2E8F0] bg-white p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-[#111827]">Filters</h2>
        {activeChips.length > 0 && (
          <button
            type="button"
            onClick={clearAll}
            className="text-xs font-semibold text-[#4F46E5] hover:underline cursor-pointer"
          >
            Clear All
          </button>
        )}
      </div>

      {!categoryParam && (
        <div>
          <label className="block text-xs font-semibold text-[#111827]">Category</label>
          <select
            value={selectedCategory}
            onChange={(e) => updateParam("category", e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name} ({c.course_count})
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label className="block text-xs font-semibold text-[#111827]">Difficulty</label>
        <select
          value={selectedDifficulty}
          onChange={(e) => updateParam("difficulty", e.target.value)}
          className="mt-1.5 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs"
        >
          <option value="">All Levels</option>
          {DIFFICULTIES.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#111827]">Program Type</label>
        <select
          value={selectedProgramType}
          onChange={(e) => updateParam("program_type", e.target.value)}
          className="mt-1.5 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs"
        >
          <option value="">All Program Types</option>
          {PROGRAM_TYPES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#111827]">Learning Format</label>
        <select
          value={selectedFormat}
          onChange={(e) => updateParam("learning_format", e.target.value)}
          className="mt-1.5 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs"
        >
          <option value="">All Formats</option>
          {FORMATS.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#111827]">Skill</label>
        <input
          type="text"
          value={selectedSkill}
          onChange={(e) => updateParam("skill", e.target.value)}
          placeholder="e.g. Python, React, SQL"
          className="mt-1.5 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs"
        />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 border-b border-[#E2E8F0] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#4F46E5]">
              Demonstration Course Catalogue
            </p>
            <h1 className="mt-1 text-2xl font-bold text-[#111827] sm:text-3xl">
              {selectedCategory
                ? categories.find((c) => c.slug === selectedCategory)?.name || "Category Courses"
                : "All Courses & Programs"}
            </h1>
            <p className="mt-1 text-xs text-[#64748B]">
              Showing {total} published demonstration {total === 1 ? "course" : "courses"}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#111827] lg:hidden cursor-pointer"
            >
              <Filter className="h-3.5 w-3.5" />
              Filters
            </button>

            <select
              value={sort}
              onChange={(e) => updateParam("sort", e.target.value)}
              aria-label="Sort courses"
              className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#111827]"
            >
              <option value="relevance">Sort: Featured &amp; Relevance</option>
              <option value="recent">Sort: Recently Added</option>
              <option value="alpha">Sort: Alphabetical (A–Z)</option>
            </select>
          </div>
        </div>

        {activeChips.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {activeChips.map((chip) => (
              <span
                key={chip.key}
                className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-[#EEF2FF] px-3 py-1 text-xs font-medium text-[#4F46E5]"
              >
                {chip.label}
                {chip.key !== "category" || !categoryParam ? (
                  <button
                    type="button"
                    onClick={() => updateParam(chip.key, "")}
                    className="hover:text-[#111827] cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                ) : null}
              </span>
            ))}
          </div>
        )}

        <div className="mt-6 grid gap-8 lg:grid-cols-12">
          <aside className={`lg:col-span-3 ${mobileFiltersOpen ? "block" : "hidden lg:block"}`}>
            {filterSidebar}
          </aside>

          <div className="lg:col-span-9">
            {loading ? (
              <LoadingSkeleton rows={6} />
            ) : courses.length === 0 ? (
              <EmptyState
                title="No courses match your filters"
                description="Try clearing some filters or browsing all available demonstration courses."
                action={
                  <button
                    type="button"
                    onClick={clearAll}
                    className="rounded-lg bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    Clear Filters
                  </button>
                }
              />
            ) : (
              <>
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {courses.map((course) => (
                    <CourseCard key={course.id} course={course} />
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="mt-8 flex items-center justify-between border-t border-[#E2E8F0] pt-4 text-xs text-[#64748B]">
                    <span>
                      Page {page} of {totalPages}
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={page <= 1}
                        onClick={() => {
                          const next = new URLSearchParams(searchParams);
                          next.set("page", String(page - 1));
                          setSearchParams(next);
                        }}
                        className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 font-semibold disabled:opacity-50 cursor-pointer"
                      >
                        Previous
                      </button>
                      <button
                        type="button"
                        disabled={page >= totalPages}
                        onClick={() => {
                          const next = new URLSearchParams(searchParams);
                          next.set("page", String(page + 1));
                          setSearchParams(next);
                        }}
                        className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 font-semibold disabled:opacity-50 cursor-pointer"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
