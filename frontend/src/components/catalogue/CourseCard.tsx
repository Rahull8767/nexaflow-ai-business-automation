import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Check, Scale } from "lucide-react";
import type { CourseListItem } from "../../types";
import { useCompare } from "../../context/CompareContext";
import { Badge } from "../ui/Badge";

const DIFFICULTY_VARIANT: Record<string, "success" | "indigo" | "warning"> = {
  Beginner: "success",
  Intermediate: "indigo",
  Advanced: "warning",
};

export function CourseCard({ course }: { course: CourseListItem }) {
  const { addCourse, removeCourse, isSelected } = useCompare();
  const compared = isSelected(course.id);

  return (
    <div className="group flex flex-col justify-between overflow-hidden rounded-xl border border-[#E2E8F0] bg-white transition-shadow hover:shadow-md">
      <div>
        {/* Clean Educational Card Header Band */}
        <Link
          to={`/courses/${course.slug}`}
          className="block border-b border-[#E2E8F0] bg-[#EEF2FF] px-5 py-4"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#4F46E5]">
              <BookOpen className="h-3.5 w-3.5" />
              {course.category_name || "Program"}
            </span>
            <Badge variant={DIFFICULTY_VARIANT[course.difficulty] || "indigo"}>
              {course.difficulty}
            </Badge>
          </div>
          <h3 className="mt-2.5 line-clamp-2 text-base font-bold text-[#111827] group-hover:text-[#4F46E5]">
            {course.title}
          </h3>
        </Link>

        <div className="p-5">
          <p className="line-clamp-2 text-xs leading-relaxed text-[#64748B]">
            {course.description}
          </p>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {course.skills.slice(0, 3).map((skill) => (
              <span
                key={skill}
                className="rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#111827]"
              >
                {skill}
              </span>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between text-[11px] text-[#64748B]">
            <span>{course.program_type}</span>
            <span>{course.duration_label || course.learning_format}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3">
        <Link
          to={`/courses/${course.slug}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#4F46E5] hover:text-[#4338CA]"
        >
          View Course
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>

        <button
          type="button"
          onClick={() => (compared ? removeCourse(course.id) : addCourse(course))}
          aria-label={compared ? `Remove ${course.title} from comparison` : `Add ${course.title} to comparison`}
          className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
            compared
              ? "border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5]"
              : "border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#111827]"
          }`}
        >
          {compared ? <Check className="h-3 w-3" /> : <Scale className="h-3 w-3" />}
          {compared ? "Comparing" : "Compare"}
        </button>
      </div>
    </div>
  );
}
