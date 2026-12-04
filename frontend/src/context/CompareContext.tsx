import React, { createContext, useContext, useState } from "react";
import type { CourseListItem } from "../types";

interface CompareContextValue {
  items: CourseListItem[];
  addCourse: (course: CourseListItem) => void;
  removeCourse: (id: number) => void;
  clear: () => void;
  isSelected: (id: number) => boolean;
}

const CompareContext = createContext<CompareContextValue | undefined>(undefined);

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CourseListItem[]>([]);

  const addCourse = (course: CourseListItem) => {
    setItems((prev) => {
      if (prev.some((c) => c.id === course.id)) return prev;
      if (prev.length >= 3) return [...prev.slice(1), course];
      return [...prev, course];
    });
  };

  const removeCourse = (id: number) => {
    setItems((prev) => prev.filter((c) => c.id !== id));
  };

  const clear = () => setItems([]);

  const isSelected = (id: number) => items.some((c) => c.id === id);

  return (
    <CompareContext.Provider value={{ items, addCourse, removeCourse, clear, isSelected }}>
      {children}
    </CompareContext.Provider>
  );
}

export function useCompare() {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error("useCompare must be used inside CompareProvider");
  return ctx;
}
