"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { OrchaClient } from "./client";
import type {
  OrchaClientConfig,
  OrchaQueryOptions,
  OrchaQueryResponse,
} from "./types";

export function useOrchaClient(config: OrchaClientConfig): OrchaClient {
  return useMemo(
    () =>
      new OrchaClient({
        baseUrl: config.baseUrl,
        apiKey: config.apiKey,
        configId: config.configId,
        modelId: config.modelId,
      }),
    [config.baseUrl, config.apiKey, config.configId, config.modelId]
  );
}

export function useOrchaQuery(config: OrchaClientConfig) {
  const client = useOrchaClient(config);
  const [data, setData] = useState<OrchaQueryResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ask = useCallback(
    async (question: string, options?: OrchaQueryOptions) => {
      setLoading(true);
      setError(null);
      try {
        const res = await client.query(question, options);
        setData(res);
        return res;
      } catch (err: any) {
        const msg = err?.message || "Query failed";
        setError(msg);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [client]
  );

  const reset = useCallback(() => {
    setData(null);
    setError(null);
  }, []);

  return { ask, data, loading, error, reset };
}

export interface OrchaChatProps extends OrchaClientConfig {
  /** Render inline inside a container or as a bottom-right floating bubble */
  mode?: "inline" | "floating";
  /** Light or dark color scheme */
  theme?: "light" | "dark";
  /** Header title */
  title?: string;
  /** Input placeholder */
  placeholder?: string;
  /** Optional starter suggestion pills */
  suggestions?: string[];
  /** Height for inline mode (default: 560) */
  height?: number | string;
  /** Max rows returned per query (default: 50) */
  maxRows?: number;
  /** Show generated SQL toggle (default: false) */
  showSqlToggle?: boolean;
}

interface Turn {
  id: string;
  role: "user" | "assistant";
  text: string;
  response?: OrchaQueryResponse;
  error?: string;
}

function TypedText({
  text,
  animate,
  accentColor,
  onDone,
}: {
  text: string;
  animate: boolean;
  accentColor: string;
  onDone?: () => void;
}) {
  const [visibleCount, setVisibleCount] = useState(() => (animate ? 0 : text.length));
  const doneRef = useRef(!animate);

  useEffect(() => {
    if (!animate) {
      setVisibleCount(text.length);
      if (!doneRef.current) {
        doneRef.current = true;
        onDone?.();
      }
      return;
    }

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion || text.length === 0) {
      setVisibleCount(text.length);
      if (!doneRef.current) {
        doneRef.current = true;
        onDone?.();
      }
      return;
    }

    doneRef.current = false;
    setVisibleCount(0);
    const stepSize = Math.max(1, Math.ceil(text.length / 45));
    const timer = window.setInterval(() => {
      setVisibleCount((prev) => {
        const next = Math.min(text.length, prev + stepSize);
        if (next >= text.length) {
          window.clearInterval(timer);
          if (!doneRef.current) {
            doneRef.current = true;
            onDone?.();
          }
        }
        return next;
      });
    }, 18);

    return () => window.clearInterval(timer);
  }, [text, animate, onDone]);

  const isTyping = animate && visibleCount < text.length;

  return (
    <span>
      {text.slice(0, visibleCount)}
      {isTyping && (
        <span
          aria-hidden="true"
          style={{
            display: "inline-block",
            width: 2,
            height: "1em",
            marginLeft: 2,
            verticalAlign: "-0.12em",
            background: accentColor,
            animation: "orcha-caret-blink 0.8s steps(1) infinite",
          }}
        />
      )}
    </span>
  );
}

function downloadCsv(columns: string[], rows: Record<string, unknown>[], filename = "orcha-results.csv") {
  const esc = (v: unknown) => {
    if (v == null) return "";
    const s = String(v);
    return s.includes(",") || s.includes('"') || s.includes("\n") ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [columns.join(","), ...rows.map((r) => columns.map((c) => esc(r[c])).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function OrchaChat({
  baseUrl,
  apiKey,
  configId,
  modelId,
  mode = "inline",
  theme = "light",
  title = "Orcha Data Assistant",
  placeholder = "Ask anything about your database...",
  suggestions = [
    "Show top 5 products by price",
    "Count total records by category",
    "Which items are running low on stock?",
  ],
  height = 560,
  maxRows = 50,
  showSqlToggle = false,
}: OrchaChatProps) {
  const client = useOrchaClient({ baseUrl, apiKey, configId, modelId });
  const [open, setOpen] = useState(mode === "inline");
  const [input, setInput] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [loading, setLoading] = useState(false);
  const [expandedSqlIds, setExpandedSqlIds] = useState<Record<string, boolean>>({});
  const [typedDoneIds, setTypedDoneIds] = useState<Record<string, boolean>>({});
  const scrollRef = useRef<HTMLDivElement>(null);

  const markTurnTyped = useCallback((id: string) => {
    setTypedDoneIds((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
    requestAnimationFrame(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    });
  }, []);

  const isDark = theme === "dark";
  const palette = {
    bg: isDark ? "#0d0a1a" : "#ffffff",
    surface: isDark ? "#13102a" : "#f8fafc",
    border: isDark ? "rgba(168,85,247,0.28)" : "#e2e8f0",
    text: isDark ? "#f1f5f9" : "#0f172a",
    muted: isDark ? "#94a3b8" : "#64748b",
    accent: "#7c3aed",
    accentSoft: isDark ? "rgba(124,58,237,0.2)" : "rgba(124,58,237,0.08)",
  };

  const scrollToBottom = () => {
    requestAnimationFrame(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    });
  };

  const handleSend = async (questionOverride?: string) => {
    const q = (questionOverride ?? input).trim();
    if (!q || loading) return;

    const userTurn: Turn = { id: `u-${Date.now()}`, role: "user", text: q };
    setTurns((prev) => [...prev, userTurn]);
    setInput("");
    setLoading(true);
    scrollToBottom();

    try {
      const res = await client.query(q, { maxRows, execute: true });
      const rowCount = res.rowCount ?? res.rows?.length ?? 0;
      const assistantTurn: Turn = {
        id: `a-${Date.now()}`,
        role: "assistant",
        text:
          res.executed !== false && rowCount === 0
            ? "No matching records found."
            : res.summary || `Returned ${rowCount} row${rowCount === 1 ? "" : "s"}.`,
        response: res,
      };
      setTurns((prev) => [...prev, assistantTurn]);
    } catch (err: any) {
      setTurns((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "assistant",
          text: "",
          error: err?.message || "Failed to query database.",
        },
      ]);
    } finally {
      setLoading(false);
      scrollToBottom();
    }
  };

  const chatWindow = (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: mode === "floating" ? 540 : height,
        width: mode === "floating" ? 420 : "100%",
        maxWidth: "100%",
        background: palette.bg,
        color: palette.text,
        border: `1px solid ${palette.border}`,
        borderRadius: 16,
        overflow: "hidden",
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        boxShadow: mode === "floating" ? "0 16px 48px rgba(0,0,0,0.28)" : "0 4px 20px rgba(0,0,0,0.06)",
      }}
    >
      <style>{`
        @keyframes orcha-ellipsis-bounce {
          0%, 80%, 100% { transform: translateY(0); opacity: 0.35; }
          40% { transform: translateY(-4px); opacity: 1; }
        }
        @keyframes orcha-caret-blink {
          0%, 49% { opacity: 1; }
          50%, 100% { opacity: 0; }
        }
      `}</style>
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "12px 16px",
          borderBottom: `1px solid ${palette.border}`,
          background: palette.surface,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: "50%",
              background: palette.accent,
              boxShadow: "0 0 8px rgba(124,58,237,0.7)",
            }}
          />
          <strong style={{ fontSize: 14 }}>{title}</strong>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {turns.length > 0 && (
            <button
              type="button"
              onClick={() => setTurns([])}
              style={{
                background: "transparent",
                border: `1px solid ${palette.border}`,
                color: palette.muted,
                borderRadius: 8,
                padding: "3px 8px",
                fontSize: 11,
                cursor: "pointer",
              }}
            >
              Clear
            </button>
          )}
          {mode === "floating" && (
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              style={{
                background: "transparent",
                border: "none",
                color: palette.muted,
                fontSize: 18,
                cursor: "pointer",
                lineHeight: 1,
              }}
            >
              ×
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div
        ref={scrollRef}
        style={{
          flex: 1,
          overflowY: "auto",
          padding: 16,
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}
      >
        {turns.length === 0 && (
          <div style={{ margin: "auto 0", textAlign: "center", padding: "12px 8px" }}>
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>
              Ask your database in plain English
            </div>
            <div style={{ fontSize: 12, color: palette.muted, marginBottom: 14 }}>
              Powered by Orcha Text-to-SQL SDK
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, justifyContent: "center" }}>
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => handleSend(s)}
                  style={{
                    background: palette.accentSoft,
                    color: palette.accent,
                    border: `1px solid ${palette.border}`,
                    borderRadius: 999,
                    padding: "6px 12px",
                    fontSize: 12,
                    cursor: "pointer",
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {turns.map((turn) => {
          const isUser = turn.role === "user";
          const cols = turn.response?.columns || (turn.response?.rows?.[0] ? Object.keys(turn.response.rows[0]) : []);
          const rows = turn.response?.rows || [];
          const sqlOpen = !!expandedSqlIds[turn.id];
          const isTypedDone = isUser || !!turn.error || !!typedDoneIds[turn.id];

          return (
            <div
              key={turn.id}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: isUser ? "flex-end" : "flex-start",
                gap: 6,
              }}
            >
              <div
                style={{
                  maxWidth: isUser ? "82%" : "100%",
                  width: !isUser && rows.length > 0 ? "100%" : undefined,
                  padding: "10px 14px",
                  borderRadius: 12,
                  fontSize: 13,
                  lineHeight: 1.55,
                  background: isUser ? palette.accent : palette.surface,
                  color: isUser ? "#ffffff" : palette.text,
                  border: isUser ? "none" : `1px solid ${palette.border}`,
                }}
              >
                {turn.error ? (
                  <div style={{ color: "#ef4444", fontWeight: 500 }}>Error: {turn.error}</div>
                ) : (
                  <div>
                    <div>
                      {isUser ? (
                        turn.text
                      ) : (
                        <TypedText
                          text={turn.text}
                          animate={!typedDoneIds[turn.id]}
                          accentColor={palette.accent}
                          onDone={() => markTurnTyped(turn.id)}
                        />
                      )}
                    </div>
                    {isTypedDone &&
                      turn.response &&
                      turn.response.executed !== false &&
                      rows.length === 0 &&
                      turn.response.summary && (
                        <div style={{ fontSize: 11, color: palette.muted, marginTop: 4 }}>
                          {turn.response.summary}
                        </div>
                      )}
                  </div>
                )}

                {isTypedDone && turn.response && rows.length === 0 && showSqlToggle && turn.response.sql && (
                  <div style={{ marginTop: 8 }}>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedSqlIds((p) => ({ ...p, [turn.id]: !p[turn.id] }))
                      }
                      style={{
                        background: "transparent",
                        border: `1px solid ${palette.border}`,
                        color: palette.accent,
                        borderRadius: 6,
                        padding: "2px 7px",
                        fontSize: 11,
                        cursor: "pointer",
                      }}
                    >
                      {sqlOpen ? "Hide SQL" : "SQL"}
                    </button>
                    {sqlOpen && (
                      <pre
                        style={{
                          margin: "6px 0 0",
                          padding: "8px 10px",
                          fontSize: 11,
                          background: palette.bg,
                          border: `1px solid ${palette.border}`,
                          borderRadius: 8,
                          overflowX: "auto",
                          whiteSpace: "pre-wrap",
                        }}
                      >
                        {turn.response.sql}
                      </pre>
                    )}
                  </div>
                )}

                {isTypedDone && turn.response && rows.length > 0 && (
                  <div
                    style={{
                      marginTop: 10,
                      border: `1px solid ${palette.border}`,
                      borderRadius: 10,
                      overflow: "hidden",
                      background: palette.bg,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "6px 10px",
                        borderBottom: `1px solid ${palette.border}`,
                        fontSize: 11,
                        color: palette.muted,
                      }}
                    >
                      <span>
                        {rows.length} rows · {cols.length} cols
                        {turn.response.perf ? ` · ${turn.response.perf.totalMs}ms` : ""}
                      </span>
                      <div style={{ display: "flex", gap: 6 }}>
                        {showSqlToggle && turn.response.sql && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedSqlIds((p) => ({ ...p, [turn.id]: !p[turn.id] }))
                            }
                            style={{
                              background: "transparent",
                              border: `1px solid ${palette.border}`,
                              color: palette.accent,
                              borderRadius: 6,
                              padding: "2px 7px",
                              fontSize: 11,
                              cursor: "pointer",
                            }}
                          >
                            {sqlOpen ? "Hide SQL" : "SQL"}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => downloadCsv(cols, rows)}
                          style={{
                            background: "transparent",
                            border: `1px solid ${palette.border}`,
                            color: palette.muted,
                            borderRadius: 6,
                            padding: "2px 7px",
                            fontSize: 11,
                            cursor: "pointer",
                          }}
                        >
                          CSV
                        </button>
                      </div>
                    </div>

                    {sqlOpen && turn.response.sql && (
                      <pre
                        style={{
                          margin: 0,
                          padding: "8px 10px",
                          fontSize: 11,
                          background: palette.surface,
                          borderBottom: `1px solid ${palette.border}`,
                          overflowX: "auto",
                          whiteSpace: "pre-wrap",
                        }}
                      >
                        {turn.response.sql}
                      </pre>
                    )}

                    <div style={{ overflowX: "auto", maxHeight: 240 }}>
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                        <thead>
                          <tr>
                            {cols.map((c) => (
                              <th
                                key={c}
                                style={{
                                  textAlign: "left",
                                  padding: "7px 10px",
                                  borderBottom: `1px solid ${palette.border}`,
                                  background: palette.surface,
                                  color: palette.accent,
                                  fontSize: 11,
                                  textTransform: "uppercase",
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {c}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {rows.slice(0, 25).map((r, ri) => (
                            <tr key={ri}>
                              {cols.map((c) => (
                                <td
                                  key={c}
                                  style={{
                                    padding: "6px 10px",
                                    borderBottom: `1px solid ${palette.border}`,
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  {r[c] == null ? "null" : String(r[c])}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {loading && (
          <div
            aria-label="Loading response"
            style={{
              alignSelf: "flex-start",
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              padding: "12px 16px",
              borderRadius: 12,
              background: palette.surface,
              border: `1px solid ${palette.border}`,
            }}
          >
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: "50%",
                  background: palette.accent,
                  display: "inline-block",
                  animation: "orcha-ellipsis-bounce 1.2s infinite ease-in-out",
                  animationDelay: `${i * 0.18}s`,
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        style={{
          display: "flex",
          gap: 8,
          padding: 12,
          borderTop: `1px solid ${palette.border}`,
          background: palette.surface,
        }}
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={placeholder}
          disabled={loading}
          style={{
            flex: 1,
            padding: "9px 12px",
            borderRadius: 10,
            border: `1px solid ${palette.border}`,
            background: palette.bg,
            color: palette.text,
            fontSize: 13,
            outline: "none",
          }}
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          style={{
            padding: "9px 16px",
            borderRadius: 10,
            border: "none",
            background: palette.accent,
            color: "#ffffff",
            fontWeight: 600,
            fontSize: 13,
            cursor: loading || !input.trim() ? "not-allowed" : "pointer",
            opacity: loading || !input.trim() ? 0.6 : 1,
          }}
        >
          Send
        </button>
      </form>
    </div>
  );

  if (mode === "inline") {
    return chatWindow;
  }

  return (
    <div style={{ position: "fixed", bottom: 20, right: 20, zIndex: 9999 }}>
      {open ? (
        chatWindow
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Orcha Data Assistant"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "12px 18px",
            borderRadius: 999,
            border: "none",
            background: palette.accent,
            color: "#ffffff",
            fontWeight: 700,
            fontSize: 13,
            cursor: "pointer",
            boxShadow: "0 8px 24px rgba(124,58,237,0.4)",
          }}
        >
          ✦ Ask Data AI
        </button>
      )}
    </div>
  );
}
