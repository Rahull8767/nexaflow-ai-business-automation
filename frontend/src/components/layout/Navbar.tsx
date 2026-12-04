import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  BookOpen,
  Bot,
  ChevronDown,
  Compass,
  Menu,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { catalogueApi } from "../../services/api";
import type { SearchSuggestion } from "../../types";

const EXPLORE_SUBJECTS = [
  { label: "Artificial Intelligence", slug: "artificial-intelligence" },
  { label: "Programming & Python", slug: "programming" },
  { label: "Web Development", slug: "web-development" },
  { label: "Industrial IoT", slug: "industrial-iot" },
  { label: "Data & Cloud", slug: "data-and-cloud" },
  { label: "Business Automation", slug: "business-automation" },
];

const EXPLORE_SKILLS = ["Python", "Machine Learning", "React", "FastAPI", "SQL", "MQTT"];
const EXPLORE_PROGRAM_TYPES = ["Certificate Course", "Specialization Track", "Skill Workshop"];
const EXPLORE_PATHWAYS = [
  { label: "AI Engineer", slug: "ai-engineer" },
  { label: "Full-Stack Developer", slug: "full-stack-developer" },
  { label: "Python Developer", slug: "python-developer" },
  { label: "Data Analyst", slug: "data-analyst" },
  { label: "Industrial IoT Engineer", slug: "industrial-iot-engineer" },
  { label: "Automation Engineer", slug: "automation-engineer" },
];

export function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();

  const [exploreOpen, setExploreOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);

  const exploreRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const isBusinessActive = location.pathname.startsWith("/business");
  const isInternshipsActive = location.pathname.startsWith("/internships");
  const isIndividualsActive = !isBusinessActive && !isInternshipsActive;

  useEffect(() => {
    setExploreOpen(false);
    setMobileOpen(false);
    setSuggestionsOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (exploreRef.current && !exploreRef.current.contains(e.target as Node)) {
        setExploreOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSuggestionsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setExploreOpen(false);
        setSuggestionsOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(() => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      catalogueApi
        .getSuggestions(trimmed, controller.signal)
        .then((res) => {
          setSuggestions(res.suggestions);
          setSuggestionsOpen(true);
        })
        .catch(() => {
          // Ignore aborted or failed suggestion requests
        });
    }, 220);

    return () => {
      clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSuggestionsOpen(false);
    if (!q) {
      navigate("/courses");
      return;
    }
    try {
      const prev = JSON.parse(localStorage.getItem("nexaflow_recent_searches") || "[]") as string[];
      const next = [q, ...prev.filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, 5);
      localStorage.setItem("nexaflow_recent_searches", JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
    navigate(`/search?q=${encodeURIComponent(q)}`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white">
      {/* Top Audience Bar */}
      <div className="bg-[#0F172A] text-xs text-slate-300">
        <div className="mx-auto flex h-9 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link
              to="/"
              className={`font-medium transition-colors ${
                isIndividualsActive ? "text-white underline underline-offset-8 decoration-[#14B8A6] decoration-2" : "hover:text-white"
              }`}
            >
              For Individuals
            </Link>
            <Link
              to="/business"
              className={`font-medium transition-colors ${
                isBusinessActive ? "text-white underline underline-offset-8 decoration-[#14B8A6] decoration-2" : "hover:text-white"
              }`}
            >
              For Businesses
            </Link>
            <Link
              to="/internships"
              className={`font-medium transition-colors ${
                isInternshipsActive ? "text-white underline underline-offset-8 decoration-[#14B8A6] decoration-2" : "hover:text-white"
              }`}
            >
              Internships
            </Link>
          </div>
          <span className="hidden text-[11px] text-slate-400 sm:inline">
            Demonstration Education &amp; AI Automation Platform
          </span>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-4">
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#4F46E5] text-white">
              <Bot className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-[#0F172A]">
              NexaFlow<span className="text-[#4F46E5]">AI</span>
            </span>
          </Link>

          {/* Explore Mega Menu */}
          <div ref={exploreRef} className="relative hidden md:block">
            <button
              type="button"
              onClick={() => setExploreOpen((prev) => !prev)}
              aria-expanded={exploreOpen}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#4F46E5] bg-white px-3.5 py-2 text-xs font-semibold text-[#4F46E5] transition-colors hover:bg-[#EEF2FF] cursor-pointer"
            >
              Explore
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${exploreOpen ? "rotate-180" : ""}`} />
            </button>

            {exploreOpen && (
              <div className="absolute left-0 top-12 z-50 w-[680px] rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xl">
                <div className="grid grid-cols-3 gap-6">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                      Browse by Subject
                    </p>
                    <ul className="mt-2.5 space-y-1.5">
                      {EXPLORE_SUBJECTS.map((s) => (
                        <li key={s.slug}>
                          <Link
                            to={`/categories/${s.slug}`}
                            onClick={() => setExploreOpen(false)}
                            className="block rounded-md px-2 py-1 text-xs font-medium text-[#111827] hover:bg-[#EEF2FF] hover:text-[#4F46E5]"
                          >
                            {s.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                      Browse by Career Path
                    </p>
                    <ul className="mt-2.5 space-y-1.5">
                      {EXPLORE_PATHWAYS.map((p) => (
                        <li key={p.slug}>
                          <Link
                            to={`/career-pathways/${p.slug}`}
                            onClick={() => setExploreOpen(false)}
                            className="block rounded-md px-2 py-1 text-xs font-medium text-[#111827] hover:bg-[#EEF2FF] hover:text-[#4F46E5]"
                          >
                            {p.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                        Popular Skills
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {EXPLORE_SKILLS.map((sk) => (
                          <Link
                            key={sk}
                            to={`/courses?skill=${encodeURIComponent(sk)}`}
                            onClick={() => setExploreOpen(false)}
                            className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-[11px] font-medium text-[#111827] hover:border-[#4F46E5] hover:text-[#4F46E5]"
                          >
                            {sk}
                          </Link>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                        Program Types
                      </p>
                      <ul className="mt-1.5 space-y-1">
                        {EXPLORE_PROGRAM_TYPES.map((pt) => (
                          <li key={pt}>
                            <Link
                              to={`/courses?program_type=${encodeURIComponent(pt)}`}
                              onClick={() => setExploreOpen(false)}
                              className="block rounded-md px-2 py-1 text-xs font-medium text-[#111827] hover:bg-[#EEF2FF] hover:text-[#4F46E5]"
                            >
                              {pt}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#E2E8F0] pt-4">
                  <Link
                    to="/courses"
                    onClick={() => setExploreOpen(false)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4F46E5] hover:underline"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Browse Complete Course Catalogue &rarr;
                  </Link>
                  <Link
                    to="/compare"
                    onClick={() => setExploreOpen(false)}
                    className="text-xs font-medium text-[#64748B] hover:text-[#111827]"
                  >
                    Compare Courses
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Global Search Bar */}
        <div ref={searchRef} className="relative flex-1 max-w-md hidden sm:block">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#64748B]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => {
                if (suggestions.length > 0) setSuggestionsOpen(true);
              }}
              placeholder="What do you want to learn?"
              aria-label="Global course and service search"
              className="w-full rounded-full border border-[#E2E8F0] bg-[#F8FAFC] py-2 pl-9 pr-4 text-xs text-[#111827] placeholder:text-[#64748B] focus:border-[#4F46E5] focus:bg-white focus:outline-none"
            />
          </form>

          {suggestionsOpen && suggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-11 z-50 overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-lg">
              <ul className="divide-y divide-[#E2E8F0]">
                {suggestions.map((s, idx) => (
                  <li key={`${s.url}-${idx}`}>
                    <Link
                      to={s.url}
                      onClick={() => setSuggestionsOpen(false)}
                      className="flex items-center justify-between px-4 py-2.5 text-xs hover:bg-[#F8FAFC]"
                    >
                      <div>
                        <p className="font-semibold text-[#111827]">{s.title}</p>
                        <p className="text-[11px] text-[#64748B]">{s.subtitle}</p>
                      </div>
                      <span className="rounded bg-[#EEF2FF] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#4F46E5]">
                        {s.type}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Main Links */}
        <nav className="hidden items-center gap-5 lg:flex" aria-label="Primary navigation">
          <Link
            to="/courses"
            className={`text-xs font-semibold transition-colors ${
              location.pathname.startsWith("/courses") || location.pathname.startsWith("/categories")
                ? "text-[#4F46E5]"
                : "text-[#111827] hover:text-[#4F46E5]"
            }`}
          >
            Courses
          </Link>
          <Link
            to="/career-pathways"
            className={`inline-flex items-center gap-1 text-xs font-semibold transition-colors ${
              location.pathname.startsWith("/career-pathways")
                ? "text-[#4F46E5]"
                : "text-[#111827] hover:text-[#4F46E5]"
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            Career Paths
          </Link>
          <Link
            to="/ai-assistant"
            className={`inline-flex items-center gap-1 text-xs font-semibold transition-colors ${
              location.pathname === "/ai-assistant"
                ? "text-[#4F46E5]"
                : "text-[#111827] hover:text-[#4F46E5]"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-[#14B8A6]" />
            AI Counsellor
          </Link>
          <Link
            to="/contact"
            className="rounded-lg bg-[#4F46E5] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#4338CA]"
          >
            Contact
          </Link>
        </nav>

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
          className="inline-flex items-center justify-center rounded-lg p-2 text-[#64748B] hover:bg-slate-100 hover:text-[#111827] lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#E2E8F0] bg-white px-4 py-4 lg:hidden">
          <form onSubmit={handleSearchSubmit} className="relative mb-4 sm:hidden">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#64748B]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="What do you want to learn?"
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-2 pl-9 pr-3 text-sm"
            />
          </form>
          <div className="flex flex-col space-y-2 text-sm">
            <Link to="/courses" className="rounded-md px-3 py-2 font-medium text-[#111827] hover:bg-slate-50">
              Explore Courses
            </Link>
            <Link to="/career-pathways" className="rounded-md px-3 py-2 font-medium text-[#111827] hover:bg-slate-50">
              Career Paths
            </Link>
            <Link to="/internships" className="rounded-md px-3 py-2 font-medium text-[#111827] hover:bg-slate-50">
              Internships
            </Link>
            <Link to="/business" className="rounded-md px-3 py-2 font-medium text-[#111827] hover:bg-slate-50">
              Business Solutions
            </Link>
            <Link to="/ai-assistant" className="rounded-md px-3 py-2 font-medium text-[#4F46E5] hover:bg-indigo-50">
              AI Career Counsellor
            </Link>
            <Link to="/compare" className="rounded-md px-3 py-2 font-medium text-[#111827] hover:bg-slate-50">
              Compare Courses
            </Link>
            <Link to="/contact" className="mt-2 rounded-lg bg-[#4F46E5] px-4 py-2.5 text-center font-semibold text-white">
              Submit Enquiry
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
