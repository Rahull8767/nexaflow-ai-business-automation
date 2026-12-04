import React from "react";

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-xl border border-[#E2E8F0] bg-white shadow-xs ${className}`}
    >
      {children}
    </div>
  );
}
