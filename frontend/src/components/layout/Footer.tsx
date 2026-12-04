import { Link } from "react-router-dom";
import { Bot } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-[#E2E8F0] bg-[#0F172A] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2">
              <Bot className="h-5 w-5 text-[#14B8A6]" />
              <span className="text-base font-bold text-white">NexaFlow AI</span>
            </div>
            <p className="mt-3 max-w-sm text-xs leading-relaxed text-slate-400">
              Intelligent Conversations. Automated Growth. An AI-powered education discovery,
              career guidance, and business automation platform.
            </p>
            <p className="mt-3 max-w-sm text-[11px] leading-relaxed text-slate-500">
              All listed courses, internship tracks, and business solutions are configurable
              demonstration content created for the Codenixia Round-1 Practical Assessment.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Explore Courses
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link to="/courses" className="hover:text-white">
                  All Courses
                </Link>
              </li>
              <li>
                <Link to="/categories/artificial-intelligence" className="hover:text-white">
                  Artificial Intelligence
                </Link>
              </li>
              <li>
                <Link to="/categories/programming" className="hover:text-white">
                  Python Programming
                </Link>
              </li>
              <li>
                <Link to="/categories/web-development" className="hover:text-white">
                  Web Development
                </Link>
              </li>
              <li>
                <Link to="/compare" className="hover:text-white">
                  Compare Courses
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Pathways &amp; Business
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link to="/career-pathways" className="hover:text-white">
                  Career Pathways
                </Link>
              </li>
              <li>
                <Link to="/internships" className="hover:text-white">
                  Internship Tracks
                </Link>
              </li>
              <li>
                <Link to="/business" className="hover:text-white">
                  Business Solutions
                </Link>
              </li>
              <li>
                <Link to="/ai-assistant" className="hover:text-white">
                  AI Career Counsellor
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Platform &amp; Help
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link to="/about" className="hover:text-white">
                  About NexaFlow
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white">
                  Contact &amp; Enquiry
                </Link>
              </li>
              <li>
                <Link to="/help" className="hover:text-white">
                  Help &amp; FAQs
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-white">
                  Privacy Notice
                </Link>
              </li>
              <li>
                <Link to="/admin/login" className="text-slate-400 hover:text-white">
                  Admin Console
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-slate-800 pt-6 text-[11px] text-slate-500 sm:flex-row">
          <span>&copy; {new Date().getFullYear()} NexaFlow AI. Demonstration Platform.</span>
          <span>Reviewers are encouraged to use synthetic contact information.</span>
        </div>
      </div>
    </footer>
  );
}
