import { Link, useLocation } from "react-router-dom";
import { Scale, X } from "lucide-react";
import { useCompare } from "../../context/CompareContext";

export function CompareBar() {
  const { items, removeCourse, clear } = useCompare();
  const location = useLocation();

  if (items.length === 0 || location.pathname === "/compare" || location.pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <div className="fixed bottom-5 left-4 z-30 flex flex-wrap items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 shadow-lg">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#111827]">
        <Scale className="h-4 w-4 text-[#4F46E5]" />
        <span>Compare ({items.length}/3):</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {items.map((c) => (
          <span
            key={c.id}
            className="inline-flex items-center gap-1 rounded-md bg-[#EEF2FF] px-2 py-0.5 text-[11px] font-medium text-[#4F46E5]"
          >
            <span className="max-w-[120px] truncate">{c.title}</span>
            <button
              type="button"
              onClick={() => removeCourse(c.id)}
              aria-label={`Remove ${c.title}`}
              className="hover:text-[#111827] cursor-pointer"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
      </div>
      <div className="flex items-center gap-2">
        {items.length >= 2 && (
          <Link
            to="/compare"
            className="rounded-lg bg-[#4F46E5] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#4338CA]"
          >
            Compare Now
          </Link>
        )}
        <button
          type="button"
          onClick={clear}
          className="text-[11px] font-medium text-[#64748B] hover:text-[#111827] cursor-pointer"
        >
          Clear
        </button>
      </div>
    </div>
  );
}
