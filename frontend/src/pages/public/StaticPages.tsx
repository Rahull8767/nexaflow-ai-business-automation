import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { catalogueApi } from "../../services/api";
import type { FAQItem } from "../../types";
import { Navbar } from "../../components/layout/Navbar";
import { Footer } from "../../components/layout/Footer";
import { LeadForm } from "../../components/leads/LeadForm";
import { Card } from "../../components/ui/Card";

export function AboutPage() {
  useEffect(() => {
    document.title = "About NexaFlow AI";
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-[#111827]">About NexaFlow AI</h1>
        <Card className="p-6 space-y-4 text-sm leading-relaxed text-[#64748B]">
          <p>
            <strong className="text-[#111827]">NexaFlow AI</strong> (*Intelligent Conversations.
            Automated Growth.*) is an AI-powered education discovery, career guidance, and business
            automation platform built for the Codenixia Round-1 Practical Assessment.
          </p>
          <p>
            The platform combines a React + TypeScript discovery interface with a FastAPI backend,
            PostgreSQL/SQLite persistence, Google Gemini structured AI reasoning, and an
            event-triggered lead qualification workflow engine.
          </p>
          <p className="rounded-lg border border-indigo-200 bg-[#EEF2FF] p-3 text-xs text-[#4F46E5]">
            Note: All listed courses, internship tracks, and business solutions are configurable
            demonstration records and do not represent official Codenixia offerings.
          </p>
        </Card>
      </main>
      <Footer />
    </div>
  );
}

export function ContactPage() {
  useEffect(() => {
    document.title = "Contact & Enquiry | NexaFlow AI";
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <Card className="p-6 sm:p-8">
          <h1 className="text-2xl font-bold text-[#111827]">Contact &amp; General Enquiry</h1>
          <p className="mt-1 mb-6 text-sm text-[#64748B]">
            Have a question about our demonstration courses, internships, or business automation
            services? Submit an enquiry below.
          </p>
          <LeadForm source="Contact Form" />
        </Card>
      </main>
      <Footer />
    </div>
  );
}

export function PrivacyPage() {
  useEffect(() => {
    document.title = "Privacy Notice | NexaFlow AI";
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-[#111827]">Privacy &amp; Data Notice</h1>
        <Card className="p-6 space-y-4 text-xs leading-relaxed text-[#64748B]">
          <p>
            <strong className="text-[#111827]">Data Collected:</strong> When you interact with the
            AI Career Counsellor or submit an enquiry form, we store your chat messages and
            submitted contact fields (name, email, optional phone, selected program/service, and
            enquiry message).
          </p>
          <p>
            <strong className="text-[#111827]">Third-Party AI Processing:</strong> Chat messages
            and retrieved knowledge context are sent to the Google Gemini API from our backend to
            generate responses.
          </p>
          <p>
            <strong className="text-[#111827]">Retention &amp; Deletion:</strong> Conversations are
            retained according to the configured retention window (90 days by default). Authorized
            administrators can delete stored conversations and lead records from the Admin Console.
          </p>
          <p>
            <strong className="text-[#111827]">Assessment Reviewers:</strong> Please use synthetic
            contact details when testing this demonstration platform. Never share passwords,
            payment details, or government IDs in chat.
          </p>
        </Card>
      </main>
      <Footer />
    </div>
  );
}

export function HelpPage() {
  const [faqs, setFaqs] = useState<FAQItem[]>([]);

  useEffect(() => {
    document.title = "Help & FAQs | NexaFlow AI";
    catalogueApi.getFaqs().then(setFaqs).catch(() => {});
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-[#111827]">Help &amp; Frequently Asked Questions</h1>
        <div className="space-y-3">
          {faqs.map((f) => (
            <Card key={f.id} className="p-5">
              <h2 className="text-sm font-bold text-[#111827]">{f.question}</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">{f.answer}</p>
            </Card>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function NotFoundPage() {
  useEffect(() => {
    document.title = "Page Not Found | NexaFlow AI";
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-20 text-center">
        <p className="text-sm font-bold text-[#4F46E5]">404</p>
        <h1 className="mt-2 text-3xl font-bold text-[#111827]">Page not found</h1>
        <p className="mt-2 text-sm text-[#64748B]">
          The page you are looking for does not exist or has been moved.
        </p>
        <div className="mt-6 flex gap-3">
          <Link
            to="/"
            className="rounded-lg bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white"
          >
            Go Home
          </Link>
          <Link
            to="/courses"
            className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#111827]"
          >
            Browse Courses
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
