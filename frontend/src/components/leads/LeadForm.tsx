import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { publicApi } from "../../services/api";
import type { LeadCreatePayload, LeadCreateResponse } from "../../types";
import { Badge, priorityVariant } from "../ui/Badge";

export const SERVICE_OPTIONS = [
  "AI & Machine Learning Training",
  "Full-Stack Web Development",
  "Python Programming",
  "Industrial IoT Training",
  "Business Automation Solutions",
  "Internship Enquiries",
  "Other / Help Me Choose",
];

export const CUSTOMER_TYPES = [
  "Student",
  "Working professional",
  "Business owner",
  "Other",
] as const;

interface LeadFormValues {
  full_name: string;
  email: string;
  phone: string;
  interested_service: string;
  customer_type: "" | "Student" | "Working professional" | "Business owner" | "Other";
  enquiry_message: string;
  preferred_contact_method: "Email" | "Phone";
  company_name: string;
  skill_level: string;
  consent: boolean;
}

interface LeadFormProps {
  preselectedService?: string | null;
  source?: LeadCreatePayload["source"];
  enquiryType?: "course" | "internship" | "business" | "general";
  entityType?: string;
  entityId?: number;
  conversationId?: string | null;
  serviceOptions?: string[];
  onSuccess?: (result: LeadCreateResponse) => void;
}

function generateIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `idem_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function LeadForm({
  preselectedService,
  source = "Website",
  enquiryType = "general",
  entityType,
  entityId,
  conversationId,
  serviceOptions,
  onSuccess,
}: LeadFormProps) {
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = useState<LeadCreateResponse | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(generateIdempotencyKey);

  const optionsList = Array.from(
    new Set([
      ...(serviceOptions && serviceOptions.length > 0 ? serviceOptions : SERVICE_OPTIONS),
      ...(preselectedService ? [preselectedService] : []),
    ])
  );

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<LeadFormValues>({
    defaultValues: {
      full_name: "",
      email: "",
      phone: "",
      interested_service: preselectedService || "",
      customer_type: enquiryType === "business" ? "Business owner" : "",
      enquiry_message: "",
      preferred_contact_method: "Email",
      company_name: "",
      skill_level: "",
      consent: false,
    },
  });

  useEffect(() => {
    if (preselectedService) {
      setValue("interested_service", preselectedService, { shouldValidate: true });
    }
  }, [preselectedService, setValue]);

  const preferredContact = watch("preferred_contact_method");

  const onSubmit = async (values: LeadFormValues) => {
    if (submitting) return;
    if (!values.customer_type) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      const result = await publicApi.submitLead({
        full_name: values.full_name.trim(),
        email: values.email.trim(),
        phone: values.phone.trim() || undefined,
        interested_service: values.interested_service,
        customer_type: values.customer_type,
        enquiry_message: values.enquiry_message.trim(),
        preferred_contact_method: values.preferred_contact_method,
        source,
        enquiry_type: enquiryType,
        entity_type: entityType,
        entity_id: entityId,
        company_name: values.company_name.trim() || undefined,
        skill_level: values.skill_level || undefined,
        consent: values.consent,
        conversation_id: conversationId || undefined,
        idempotency_key: idempotencyKey,
      });

      setSubmittedResult(result);
      reset({
        full_name: "",
        email: "",
        phone: "",
        interested_service: preselectedService || "",
        customer_type: "",
        enquiry_message: "",
        preferred_contact_method: "Email",
        company_name: "",
        skill_level: "",
        consent: false,
      });
      onSuccess?.(result);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Failed to submit enquiry. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedResult) {
    return (
      <div className="rounded-xl border border-green-200 bg-green-50/70 p-6 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-[#16A34A]" />
        <h3 className="mt-3 text-lg font-semibold text-[#111827]">
          Enquiry Submitted Successfully
        </h3>
        <p className="mt-2 text-sm text-[#111827]">
          Your enquiry has been submitted successfully. Your reference number is{" "}
          <span className="font-mono font-bold text-[#4F46E5]">
            {submittedResult.reference_id}
          </span>
          .
        </p>
        <p className="mt-1 text-xs text-[#64748B]">
          Our team can review your enquiry in the dashboard.
        </p>
        <div className="mt-4 flex items-center justify-center gap-2">
          <Badge variant={priorityVariant(submittedResult.priority)}>
            Priority: {submittedResult.priority}
          </Badge>
          <Badge variant="indigo">Score: {submittedResult.score}/100</Badge>
        </div>
        <button
          type="button"
          onClick={() => {
            setSubmittedResult(null);
            setIdempotencyKey(generateIdempotencyKey());
          }}
          className="mt-5 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#111827] hover:bg-slate-50 cursor-pointer"
        >
          Submit Another Enquiry
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
          <span>{submitError}</span>
        </div>
      )}

      {preselectedService && (
        <div className="rounded-lg border border-indigo-200 bg-[#EEF2FF] px-3.5 py-2 text-xs font-medium text-[#4F46E5]">
          Enquiring about: <strong>{preselectedService}</strong>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="full_name" className="block text-xs font-semibold text-[#111827]">
            Full Name *
          </label>
          <input
            id="full_name"
            type="text"
            {...register("full_name", {
              validate: (v) => {
                const t = v.trim();
                if (!t) return "Full name is required.";
                if (t.length < 2) return "Enter at least 2 characters.";
                if (t.length > 150) return "Maximum 150 characters.";
                return true;
              },
            })}
            placeholder="e.g. Aarav Sharma"
            className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#111827] focus:border-[#4F46E5] focus:outline-none"
          />
          {errors.full_name && (
            <p className="mt-1 text-xs text-[#DC2626]">{errors.full_name.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="email" className="block text-xs font-semibold text-[#111827]">
            {enquiryType === "business" ? "Business Email *" : "Email Address *"}
          </label>
          <input
            id="email"
            type="email"
            {...register("email", {
              validate: (v) => {
                const t = v.trim();
                if (!t) return "Email address is required.";
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) {
                  return "Enter a valid email address.";
                }
                if (t.length > 255) return "Maximum 255 characters.";
                return true;
              },
            })}
            placeholder="you@example.com"
            className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#111827] focus:border-[#4F46E5] focus:outline-none"
          />
          {errors.email && (
            <p className="mt-1 text-xs text-[#DC2626]">{errors.email.message}</p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="phone" className="block text-xs font-semibold text-[#111827]">
            Phone Number {preferredContact === "Phone" ? "*" : "(Optional)"}
          </label>
          <input
            id="phone"
            type="tel"
            {...register("phone", {
              validate: (value) => {
                const trimmed = value.trim();
                if (preferredContact === "Phone" && !trimmed) {
                  return "Phone number is required when Phone contact is selected.";
                }
                if (trimmed && !/^\+?[0-9\s\-()]{7,20}$/.test(trimmed)) {
                  return "Enter a valid phone number (7–20 digits, e.g. +91 98765 43210).";
                }
                return true;
              },
            })}
            placeholder="+91 98765 43210"
            className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#111827] focus:border-[#4F46E5] focus:outline-none"
          />
          {errors.phone && (
            <p className="mt-1 text-xs text-[#DC2626]">{errors.phone.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="customer_type" className="block text-xs font-semibold text-[#111827]">
            Customer Type *
          </label>
          <select
            id="customer_type"
            {...register("customer_type", {
              required: "Please select your customer type.",
            })}
            className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#111827] focus:border-[#4F46E5] focus:outline-none"
          >
            <option value="">Select customer type</option>
            {CUSTOMER_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
          {errors.customer_type && (
            <p className="mt-1 text-xs text-[#DC2626]">{errors.customer_type.message}</p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="interested_service" className="block text-xs font-semibold text-[#111827]">
            Interested Course / Service *
          </label>
          <select
            id="interested_service"
            {...register("interested_service", {
              required: "Please select an interested service or course.",
            })}
            className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#111827] focus:border-[#4F46E5] focus:outline-none"
          >
            <option value="">Select interested service</option>
            {optionsList.map((service) => (
              <option key={service} value={service}>
                {service}
              </option>
            ))}
          </select>
          {errors.interested_service && (
            <p className="mt-1 text-xs text-[#DC2626]">{errors.interested_service.message}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="preferred_contact_method"
            className="block text-xs font-semibold text-[#111827]"
          >
            Preferred Contact Method *
          </label>
          <select
            id="preferred_contact_method"
            {...register("preferred_contact_method", { required: true })}
            className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#111827] focus:border-[#4F46E5] focus:outline-none"
          >
            <option value="Email">Email</option>
            <option value="Phone">Phone</option>
          </select>
        </div>
      </div>

      {enquiryType === "business" && (
        <div>
          <label htmlFor="company_name" className="block text-xs font-semibold text-[#111827]">
            Company Name (Optional)
          </label>
          <input
            id="company_name"
            type="text"
            {...register("company_name")}
            placeholder="Your organization name"
            className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#111827] focus:border-[#4F46E5] focus:outline-none"
          />
        </div>
      )}

      {(enquiryType === "course" || enquiryType === "internship") && (
        <div>
          <label htmlFor="skill_level" className="block text-xs font-semibold text-[#111827]">
            Current Skill Level / Background (Optional)
          </label>
          <select
            id="skill_level"
            {...register("skill_level")}
            className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#111827] focus:border-[#4F46E5] focus:outline-none"
          >
            <option value="">Select current level</option>
            <option value="Complete Beginner">Complete Beginner</option>
            <option value="Some Experience">Some Experience</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </div>
      )}

      <div>
        <label htmlFor="enquiry_message" className="block text-xs font-semibold text-[#111827]">
          {enquiryType === "business" ? "Business Requirement *" : "Enquiry Message *"}
        </label>
        <textarea
          id="enquiry_message"
          rows={3}
          {...register("enquiry_message", {
            validate: (v) => {
              const t = v.trim();
              if (!t) return "Enquiry message is required.";
              if (t.length < 5) return "Please provide at least 5 characters.";
              if (t.length > 3000) return "Maximum 3000 characters.";
              return true;
            },
          })}
          placeholder="Tell us about your learning goals, internship interest, or automation requirements..."
          className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#111827] focus:border-[#4F46E5] focus:outline-none"
        />
        {errors.enquiry_message && (
          <p className="mt-1 text-xs text-[#DC2626]">{errors.enquiry_message.message}</p>
        )}
      </div>

      <div>
        <label className="flex items-start gap-2.5 text-xs text-[#64748B] cursor-pointer">
          <input
            type="checkbox"
            {...register("consent", {
              required: "You must consent to submit an enquiry.",
            })}
            className="mt-0.5 h-4 w-4 rounded border-[#E2E8F0] text-[#4F46E5] focus:ring-[#4F46E5]"
          />
          <span>
            I agree to allow NexaFlow AI to store and process my enquiry details so the team can
            review and respond to my request.
          </span>
        </label>
        {errors.consent && (
          <p className="mt-1 text-xs text-[#DC2626]">{errors.consent.message}</p>
        )}
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#4F46E5] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#4338CA] disabled:opacity-60 cursor-pointer"
      >
        {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
        {submitting ? "Submitting Enquiry..." : "Submit Enquiry"}
      </button>
    </form>
  );
}
