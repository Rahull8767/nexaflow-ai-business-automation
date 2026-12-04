import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, RefreshCw, ShieldCheck, XCircle } from "lucide-react";
import { adminApi, publicApi } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { Card } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { formatLocalDateTime } from "../../utils/date";

export function AdminSettingsPage() {
  const { admin } = useAuth();
  const [health, setHealth] = useState<{
    status: string;
    database: string;
    ai_configured: boolean;
  } | null>(null);

  const [diagnostics, setDiagnostics] = useState<{
    provider: string;
    api_key_configured: boolean;
    configured_model: string;
    connection_status: string;
    last_success_at: string | null;
    last_error_category: string | null;
    last_response_time_ms: number | null;
    test_passed?: boolean;
    detail?: string;
  } | null>(null);
  const [testing, setTesting] = useState(false);

  const loadAll = useCallback(async () => {
    const [h, d] = await Promise.allSettled([
      publicApi.health(),
      adminApi.getAiDiagnostics(),
    ]);
    if (h.status === "fulfilled") setHealth(h.value);
    if (d.status === "fulfilled") setDiagnostics(d.value);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleTestConnection = async () => {
    if (testing) return;
    setTesting(true);
    try {
      const res = await adminApi.testAiConnection();
      setDiagnostics(res);
    } catch {
      // Handled gracefully
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">Platform Settings &amp; Diagnostics</h1>
        <p className="text-sm text-[#64748B]">
          Runtime configuration overview, AI service diagnostics, and security controls.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
            <ShieldCheck className="h-4 w-4 text-[#6366F1]" />
            Administrator Account
          </div>
          <dl className="mt-4 space-y-2 text-xs">
            <div className="flex justify-between">
              <dt className="text-[#64748B]">Email</dt>
              <dd className="font-semibold text-[#0F172A]">{admin?.email}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#64748B]">Role</dt>
              <dd>
                <Badge variant="indigo">{admin?.role}</Badge>
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#64748B]">API &amp; Database</dt>
              <dd className="font-semibold text-[#16A34A]">
                {health ? `${health.status} (${health.database})` : "Checking..."}
              </dd>
            </div>
          </dl>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#0F172A]">AI Service Diagnostics</h2>
            <button
              type="button"
              disabled={testing}
              onClick={() => void handleTestConnection()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${testing ? "animate-spin" : ""}`} />
              {testing ? "Testing..." : "Test Connection"}
            </button>
          </div>
          {diagnostics ? (
            <dl className="mt-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <dt className="text-[#64748B]">AI Provider</dt>
                <dd className="font-semibold text-[#0F172A]">{diagnostics.provider}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#64748B]">API Key Configured</dt>
                <dd className="font-semibold">
                  {diagnostics.api_key_configured ? (
                    <span className="inline-flex items-center gap-1 text-[#16A34A]">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Yes
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[#DC2626]">
                      <XCircle className="h-3.5 w-3.5" /> No
                    </span>
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#64748B]">Configured Model</dt>
                <dd className="font-mono font-semibold text-[#0F172A]">
                  {diagnostics.configured_model}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#64748B]">Connection Status</dt>
                <dd>
                  <Badge
                    variant={
                      diagnostics.connection_status === "connected"
                        ? "success"
                        : diagnostics.connection_status === "error"
                        ? "error"
                        : "neutral"
                    }
                  >
                    {diagnostics.connection_status}
                  </Badge>
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#64748B]">Last Response Time</dt>
                <dd className="font-semibold text-[#0F172A]">
                  {diagnostics.last_response_time_ms !== null
                    ? `${diagnostics.last_response_time_ms} ms`
                    : "—"}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#64748B]">Last Success</dt>
                <dd className="text-[#0F172A]">
                  {diagnostics.last_success_at
                    ? formatLocalDateTime(diagnostics.last_success_at)
                    : "—"}
                </dd>
              </div>
              {diagnostics.last_error_category && (
                <div className="flex items-center justify-between">
                  <dt className="text-[#64748B]">Last Error Category</dt>
                  <dd className="font-mono text-[#DC2626]">{diagnostics.last_error_category}</dd>
                </div>
              )}
              {diagnostics.detail && (
                <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-[11px] text-[#0F172A]">
                  {diagnostics.detail}
                </div>
              )}
            </dl>
          ) : (
            <p className="mt-4 text-xs text-[#64748B]">Loading diagnostics...</p>
          )}
        </Card>
      </div>

      <Card className="p-6">
        <h2 className="text-sm font-semibold text-[#0F172A]">Data Retention &amp; Privacy Policy</h2>
        <p className="mt-2 text-xs leading-relaxed text-[#64748B]">
          Anonymous AI chat sessions are protected by SHA-256 hashed session ownership tokens so
          visitors cannot enumerate other users&apos; conversations. Conversations are retained
          according to the configured retention window (default 90 days) and can be deleted at any
          time from the AI Conversations console. Lead scoring uses only transparent, rule-based
          criteria without demographic or sensitive personal attributes.
        </p>
      </Card>
    </div>
  );
}
