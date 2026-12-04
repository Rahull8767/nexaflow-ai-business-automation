import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Bot,
  Loader2,
  Maximize2,
  Minimize2,
  PlusCircle,
  RefreshCw,
  Send,
  Sparkles,
  User,
} from "lucide-react";
import { publicApi } from "../../services/api";
import type { ChatMessage, PageContext } from "../../types";
import { formatLocalTime } from "../../utils/date";

const SUGGESTED_QUESTIONS = [
  "What courses are available?",
  "Which course is best for a beginner?",
  "Tell me about AI and Machine Learning.",
  "Do you offer internships?",
  "Can you help automate my business?",
  "Recommend a learning path for AI Engineer.",
];

interface ChatAssistantProps {
  onOpenLeadForm: (prefillService?: string | null, conversationId?: string | null) => void;
  prefillPrompt?: { text: string; nonce: number } | null;
  pageContext?: PageContext;
  fullPage?: boolean;
}

function getActionLabel(msg: ChatMessage): string {
  const svc = msg.interested_service;
  if (msg.suggested_action === "request_consultation" || svc === "Business Automation Solutions") {
    return "Request a Business Consultation";
  }
  if (svc === "Internship Enquiries") return "Apply for Internship Information";
  if (svc) return `Submit ${svc} Enquiry`;
  if (msg.detected_intent === "human_assistance") return "Speak with the Team";
  return "Open Enquiry Form";
}

export function ChatAssistant({
  onOpenLeadForm,
  prefillPrompt,
  pageContext,
  fullPage = false,
}: ChatAssistantProps) {
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [initializing, setInitializing] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFailedText, setLastFailedText] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);

  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const conversationGenerationRef = useRef(0);
  const shouldAutoScrollRef = useRef(true);
  const abortControllerRef = useRef<AbortController | null>(null);

  const scrollToLatestMessage = useCallback(() => {
    const container = messagesContainerRef.current;
    if (!container) return;
    container.scrollTo({
      top: container.scrollHeight,
      behavior: "smooth",
    });
  }, []);

  const handleContainerScroll = () => {
    const container = messagesContainerRef.current;
    if (!container) return;
    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    shouldAutoScrollRef.current = distanceFromBottom < 100;
  };

  const startNewConversation = useCallback(async () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;

    conversationGenerationRef.current += 1;
    const currentGen = conversationGenerationRef.current;

    setInitializing(true);
    setSending(false);
    setError(null);
    setLastFailedText(null);
    setInput("");
    shouldAutoScrollRef.current = true;

    try {
      const res = await publicApi.createConversation();
      if (conversationGenerationRef.current !== currentGen) return;
      setConversationId(res.conversation_id);
      setSessionToken(res.session_token);
      setMessages([
        {
          id: Date.now(),
          role: "assistant",
          content: res.welcome_message,
          created_at: res.created_at,
        },
      ]);
    } catch (err) {
      if (conversationGenerationRef.current !== currentGen) return;
      setConversationId(null);
      setSessionToken(null);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to start chat session. Please check your connection and retry."
      );
    } finally {
      if (conversationGenerationRef.current === currentGen) {
        setInitializing(false);
      }
    }
  }, []);

  useEffect(() => {
    void startNewConversation();
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [startNewConversation]);

  useEffect(() => {
    if (prefillPrompt?.text) {
      setInput(prefillPrompt.text);
      setTimeout(() => {
        textareaRef.current?.focus({ preventScroll: true });
      }, 120);
    }
  }, [prefillPrompt]);

  useEffect(() => {
    if (shouldAutoScrollRef.current) {
      scrollToLatestMessage();
    }
  }, [messages, sending, error, scrollToLatestMessage]);

  useEffect(() => {
    if (!expanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpanded(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [expanded]);

  const sendText = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || !conversationId || !sessionToken || sending) return;

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const requestGen = conversationGenerationRef.current;
    const targetConversationId = conversationId;

    shouldAutoScrollRef.current = true;
    setError(null);
    setLastFailedText(null);
    setSending(true);

    try {
      const res = await publicApi.sendMessage(
        {
          conversation_id: targetConversationId,
          session_token: sessionToken,
          message: trimmed,
          page_context: pageContext,
        },
        controller.signal
      );

      if (conversationGenerationRef.current !== requestGen) return;

      const enrichedAssistantMsg: ChatMessage = {
        ...res.assistant_message,
        suggested_action: res.lead_interest
          ? res.suggested_action
          : res.assistant_message.suggested_action,
        interested_service: res.interested_service,
        knowledge_sources: res.knowledge_sources || [],
        recommended_courses: res.recommended_courses || [],
      };

      setMessages((prev) => [...prev, res.user_message, enrichedAssistantMsg]);
      setInput("");
      textareaRef.current?.focus({ preventScroll: true });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      if (conversationGenerationRef.current !== requestGen) return;
      setLastFailedText(trimmed);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to generate a response. Please try again."
      );
    } finally {
      if (conversationGenerationRef.current === requestGen) {
        setSending(false);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!input.trim() || sending) return;
    void sendText(input);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!input.trim() || sending) return;
      void sendText(input);
    }
  };

  const hasConversationStarted = messages.length > 1;
  const containerHeight = expanded
    ? "h-[85vh] w-full max-w-3xl"
    : fullPage
    ? "h-[640px]"
    : "h-[480px] sm:h-[520px]";

  const chatCard = (
    <div
      className={`flex min-h-0 flex-col overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-sm ${containerHeight}`}
    >
      {/* Compact Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-[#E2E8F0] bg-[#0F172A] px-4 py-2.5 text-white">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800 text-[#14B8A6]">
            <Bot className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold leading-tight">NexaFlow AI Counsellor</h3>
            <p className="text-[11px] text-slate-300">
              {pageContext?.entity_title
                ? `Context: ${pageContext.entity_title}`
                : "Course, Career & Business Guidance"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void startNewConversation()}
            disabled={initializing}
            title="Start a new conversation"
            aria-label="Start a new conversation"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700 disabled:opacity-50 cursor-pointer"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>New Chat</span>
          </button>
          {!fullPage && (
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              title={expanded ? "Collapse chat view" : "Expand chat view"}
              aria-label={expanded ? "Collapse chat view" : "Expand chat view"}
              className="inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-200 transition-colors hover:bg-slate-700 cursor-pointer"
            >
              {expanded ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Isolated Scrollable Messages Container */}
      <div
        ref={messagesContainerRef}
        onScroll={handleContainerScroll}
        className="chat-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain bg-[#F8FAFC] p-4"
      >
        {initializing ? (
          <div className="flex h-full items-center justify-center text-sm text-[#64748B]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#4F46E5]" />
            Starting conversation...
          </div>
        ) : (
          <>
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              const showAction =
                !isUser &&
                (msg.suggested_action === "open_lead_form" ||
                  msg.suggested_action === "request_consultation" ||
                  (msg.suggested_action === "suggest_service" && Boolean(msg.interested_service)));

              return (
                <div key={msg.id} className="space-y-2">
                  <div className={`flex items-start gap-2.5 ${isUser ? "flex-row-reverse" : ""}`}>
                    <div
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                        isUser
                          ? "bg-[#4F46E5] text-white"
                          : "border border-[#E2E8F0] bg-white text-[#0F172A]"
                      }`}
                    >
                      {isUser ? (
                        <User className="h-3.5 w-3.5" />
                      ) : (
                        <Bot className="h-3.5 w-3.5 text-[#14B8A6]" />
                      )}
                    </div>
                    <div
                      className={`max-w-[84%] break-words rounded-xl px-3 py-2 text-sm leading-relaxed shadow-2xs ${
                        isUser
                          ? "bg-[#4F46E5] text-white"
                          : "border border-[#E2E8F0] bg-white text-[#111827]"
                      }`}
                    >
                      {isUser ? (
                        <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                      ) : (
                        <div className="prose prose-sm max-w-none break-words prose-p:my-1 prose-ul:my-1 prose-li:my-0.5 text-[#111827]">
                          <ReactMarkdown>{msg.content}</ReactMarkdown>
                        </div>
                      )}
                      <div
                        className={`mt-1 text-[10px] ${
                          isUser ? "text-indigo-100" : "text-[#64748B]"
                        }`}
                      >
                        {formatLocalTime(msg.created_at)}
                      </div>
                    </div>
                  </div>

                  {/* Recommended Course Cards from Published Catalogue */}
                  {!isUser && msg.recommended_courses && msg.recommended_courses.length > 0 && (
                    <div className="ml-9 grid gap-2 sm:grid-cols-2">
                      {msg.recommended_courses.map((rec) => (
                        <div
                          key={rec.id}
                          className="rounded-lg border border-[#E2E8F0] bg-white p-3 shadow-2xs"
                        >
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#4F46E5]">
                            {rec.category_name} • {rec.difficulty}
                          </span>
                          <p className="mt-0.5 text-xs font-bold text-[#111827]">{rec.title}</p>
                          <p className="mt-1 text-[11px] text-[#64748B]">{rec.reason}</p>
                          <div className="mt-2.5 flex items-center gap-3">
                            <Link
                              to={`/courses/${rec.slug}`}
                              onClick={() => setExpanded(false)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#4F46E5] hover:underline"
                            >
                              View Course <ArrowRight className="h-3 w-3" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => {
                                setExpanded(false);
                                onOpenLeadForm(rec.title, conversationId);
                              }}
                              className="text-[11px] font-semibold text-[#111827] hover:text-[#4F46E5] cursor-pointer"
                            >
                              Enquire
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Per-message knowledge sources & contextual action */}
                  {!isUser &&
                    ((msg.knowledge_sources && msg.knowledge_sources.length > 0) || showAction) && (
                      <div className="ml-9 flex flex-wrap items-center gap-2">
                        {msg.knowledge_sources?.map((src) => (
                          <span
                            key={src.id}
                            className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2 py-0.5 text-[10px] text-[#64748B]"
                          >
                            <BookOpen className="h-2.5 w-2.5 text-[#14B8A6]" />
                            {src.title}
                          </span>
                        ))}

                        {showAction && (
                          <button
                            type="button"
                            onClick={() => {
                              setExpanded(false);
                              onOpenLeadForm(msg.interested_service ?? null, conversationId);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-[#4338CA] cursor-pointer"
                          >
                            <Sparkles className="h-3 w-3" />
                            {getActionLabel(msg)}
                          </button>
                        )}
                      </div>
                    )}
                </div>
              );
            })}

            {/* Suggested questions shown only when conversation is empty */}
            {!hasConversationStarted && !sending && (
              <div className="pt-1">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Suggested Questions
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      disabled={initializing || sending || !conversationId}
                      onClick={() => void sendText(q)}
                      className="rounded-full border border-[#E2E8F0] bg-white px-3 py-1 text-xs font-medium text-[#111827] transition-colors hover:border-[#4F46E5] hover:bg-[#EEF2FF] disabled:opacity-50 cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {sending && (
              <div className="flex items-start gap-2.5">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#E2E8F0] bg-white">
                  <Bot className="h-3.5 w-3.5 text-[#14B8A6]" />
                </div>
                <div className="flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#64748B]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#4F46E5]" />
                  Generating response...
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
                  <div className="flex-1">
                    <p className="font-medium">{error}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {!conversationId ? (
                        <button
                          type="button"
                          onClick={() => void startNewConversation()}
                          className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-white px-2.5 py-1 font-medium text-red-700 hover:bg-red-100 cursor-pointer"
                        >
                          <RefreshCw className="h-3 w-3" />
                          Retry Connection
                        </button>
                      ) : (
                        lastFailedText && (
                          <button
                            type="button"
                            onClick={() => void sendText(lastFailedText)}
                            className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-white px-2.5 py-1 font-medium text-red-700 hover:bg-red-100 cursor-pointer"
                          >
                            <RefreshCw className="h-3 w-3" />
                            Retry
                          </button>
                        )
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setExpanded(false);
                          onOpenLeadForm(null, conversationId);
                        }}
                        className="rounded-md bg-[#4F46E5] px-2.5 py-1 font-medium text-white hover:bg-[#4338CA] cursor-pointer"
                      >
                        Submit Enquiry Instead
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Stationary Input Form */}
      <form
        onSubmit={handleSubmit}
        className="flex shrink-0 items-end gap-2 border-t border-[#E2E8F0] bg-white p-3"
      >
        <textarea
          ref={textareaRef}
          rows={1}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask me anything..."
          maxLength={2000}
          disabled={initializing || sending || !conversationId}
          aria-label="Chat message input"
          className="max-h-28 min-h-[38px] flex-1 resize-none rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-sm text-[#111827] placeholder:text-[#64748B] focus:border-[#4F46E5] focus:bg-white focus:outline-none disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={initializing || sending || !input.trim() || !conversationId}
          aria-label="Send message"
          className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-lg bg-[#4F46E5] text-white transition-colors hover:bg-[#4338CA] disabled:opacity-50 cursor-pointer"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>

      {/* Stationary Footer Disclaimer */}
      <div className="shrink-0 border-t border-[#E2E8F0] bg-slate-50 px-3 py-1.5 text-center text-[11px] text-[#64748B]">
        AI-generated responses may contain mistakes. Conversations may be stored to support
        enquiries.
      </div>
    </div>
  );

  if (expanded) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
        role="dialog"
        aria-modal="true"
        aria-label="Expanded AI Assistant"
      >
        {chatCard}
      </div>
    );
  }

  return chatCard;
}
