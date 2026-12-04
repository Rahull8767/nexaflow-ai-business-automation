import React from "react";

type BadgeVariant =
  | "default"
  | "indigo"
  | "teal"
  | "success"
  | "warning"
  | "error"
  | "neutral";

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default: "bg-slate-100 text-slate-800 border-slate-200",
  indigo: "bg-indigo-50 text-indigo-700 border-indigo-200",
  teal: "bg-teal-50 text-teal-700 border-teal-200",
  success: "bg-green-50 text-green-700 border-green-200",
  warning: "bg-amber-50 text-amber-700 border-amber-200",
  error: "bg-red-50 text-red-700 border-red-200",
  neutral: "bg-slate-50 text-slate-600 border-slate-200",
};

export function Badge({
  children,
  variant = "default",
  className = "",
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

export function priorityVariant(priority: string): BadgeVariant {
  if (priority === "Hot") return "error";
  if (priority === "Warm") return "warning";
  return "indigo";
}

export function statusVariant(status: string): BadgeVariant {
  switch (status) {
    case "Converted":
    case "Completed":
    case "Success":
      return "success";
    case "Qualified":
    case "In Progress":
    case "Running":
      return "indigo";
    case "Contacted":
    case "Partially Completed":
      return "warning";
    case "Failed":
      return "error";
    case "Skipped":
    case "Closed":
      return "neutral";
    default:
      return "teal";
  }
}
