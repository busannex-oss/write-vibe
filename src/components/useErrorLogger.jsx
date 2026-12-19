import { useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { shouldLogError } from "@/lib/query-client";
import { getTraceId } from "@/lib/trace";

/**
 * Global error logger hook.
 * Call once at the app root (Layout) to catch:
 *   - Unhandled JS errors
 *   - Unhandled promise rejections
 *   - Network 403 / 404 from fetch/axios
 *
 * Preventative: deduplicates errors by message+page within a 60s window so
 * repeating errors (failing queries, render loops) don't flood the dashboard.
 */
export function useErrorLogger(user) {
  const userRef = useRef(user);
  useEffect(() => { userRef.current = user; }, [user]);

  useEffect(() => {
    const logError = async (payload) => {
      const page = window.location.pathname;
      const dedupeKey = `${payload.error_type}:${payload.status_code ?? ''}:${page}`;
      if (!shouldLogError(dedupeKey)) return;
      try {
        base44.entities.SystemTrace.create({
          trace_id: getTraceId(),
          kind: "error",
          source: page,
          status: "error",
          message: payload.message,
          user_email: userRef.current?.email,
        }).catch(() => {});
        await base44.entities.ErrorLog.create({
          ...payload,
          user_email: userRef.current?.email || "anonymous",
          page,
        });
      } catch (_) {}
    };

    // Unhandled JS errors
    const onError = () => {
      logError({ error_type: "runtime", message: "Unhandled browser error", severity: "high" });
    };

    // Unhandled promise rejections
    const onUnhandledRejection = (event) => {
      const err = event.reason;
      const message = typeof err?.message === 'string' ? err.message : '';
      const statusCode = err?.response?.status || err?.status;

      let error_type = "unknown";
      let severity = "high";

      if (statusCode === 403) { error_type = "auth_403"; severity = "critical"; }
      else if (statusCode === 404) { error_type = "not_found_404"; severity = "medium"; }
      else if (statusCode >= 400) { error_type = "network"; severity = "high"; }
      else if (message.includes("query") || message.includes("fetch")) { error_type = "query"; }

      logError({
        error_type,
        message: `Unhandled request or application error (${error_type})`,
        status_code: Number.isInteger(statusCode) && statusCode >= 100 && statusCode <= 599 ? statusCode : undefined,
        severity
      });
    };

    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onUnhandledRejection);

    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onUnhandledRejection);
    };
  }, []);
}