"use client";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useState } from "react";
import type { ChatMessage, JobResult, SearchResult, ToolCall } from "@/lib/types";
import { Copy, Check, Globe, Briefcase, ChevronDown, ChevronUp, ExternalLink } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

function CopyBtn({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
      style={{
        display: "flex", alignItems: "center", gap: 4,
        padding: "3px 8px", borderRadius: 5, border: "none",
        background: copied ? "var(--green-subtle, rgba(34,197,94,0.1))" : "var(--bg3)",
        color: copied ? "var(--green)" : "var(--text3)",
        cursor: "pointer", fontSize: 11,
      }}
    >
      {copied ? <Check size={11} /> : <Copy size={11} />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

function ToolCallBadge({ tc }: { tc: ToolCall }) {
  const [open, setOpen] = useState(false);
  const running = tc.status === "running";

  const icons: Record<string, string> = {
    web_search: "🔍", job_search: "💼", calculate: "🧮", get_time: "🕐",
  };

  return (
    <div
      style={{
        borderRadius: 8, border: "1px solid var(--border)",
        marginBottom: 8, overflow: "hidden",
        background: running ? undefined : "var(--bg3)",
      }}
      className={running ? "tool-running" : ""}
    >
      <button
        onClick={() => !running && setOpen(!open)}
        style={{
          display: "flex", alignItems: "center", gap: 8,
          width: "100%", padding: "8px 12px",
          border: "none", background: "none",
          cursor: running ? "default" : "pointer",
          textAlign: "left",
        }}
      >
        <span>{icons[tc.name] || "🔧"}</span>
        <span style={{ fontSize: 12, fontWeight: 500, color: "var(--text2)", flex: 1 }}>
          {running ? `Running ${tc.name}…` : `Used ${tc.name}`}
        </span>
        {!running && (
          <span style={{ color: "var(--text3)" }}>
            {open ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </span>
        )}
        {running && (
          <div style={{ display: "flex", gap: 3 }}>
            {[0, 0.2, 0.4].map((d, i) => (
              <div key={i} style={{
                width: 5, height: 5, borderRadius: "50%",
                background: "var(--accent)",
                animation: `bounce 1.2s ${d}s ease-in-out infinite`,
              }} />
            ))}
          </div>
        )}
      </button>

      {open && tc.result && (
        <div style={{ padding: "8px 12px", borderTop: "1px solid var(--border)" }}>
          <pre style={{
            fontSize: 11, color: "var(--text2)", whiteSpace: "pre-wrap",
            wordBreak: "break-word", maxHeight: 200, overflow: "auto",
            fontFamily: "ui-monospace, monospace",
          }}>
            {tc.result.length > 1000 ? tc.result.slice(0, 1000) + "…" : tc.result}
          </pre>
        </div>
      )}
    </div>
  );
}

function SearchResults({ results }: { results: SearchResult[] }) {
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? results : results.slice(0, 3);
  return (
    <div style={{ marginTop: 12, borderTop: "1px solid var(--border)", paddingTop: 12 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
        <Globe size={13} style={{ color: "var(--accent)" }} />
        <span style={{ fontSize: 12, fontWeight: 500, color: "var(--text2)" }}>
          {results.length} web sources
        </span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {shown.map((r, i) => (
          <a key={i} href={r.url} target="_blank" rel="noopener noreferrer"
            style={{
              display: "block", padding: "8px 10px", borderRadius: 7,
              background: "var(--bg3)", border: "1px solid var(--border)",
              textDecoration: "none", color: "inherit",
              transition: "border-color 0.15s",
            }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.borderColor = "var(--accent)"}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.borderColor = "var(--border)"}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
              <div style={{ fontSize: 12, fontWeight: 500, color: "var(--accent)", flex: 1, lineHeight: 1.4 }}>
                {r.title}
              </div>
              <ExternalLink size={11} style={{ color: "var(--text3)", flexShrink: 0, marginTop: 1 }} />
            </div>
            {r.content && (
              <div style={{ fontSize: 11, color: "var(--text2)", marginTop: 3, lineHeight: 1.5,
                overflow: "hidden", textOverflow: "ellipsis",
                display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>
                {r.content}
              </div>
            )}
            <div style={{ fontSize: 10, color: "var(--text3)", marginTop: 3 }}>
              {new URL(r.url).hostname}
            </div>
          </a>
        ))}
      </div>
      {results.length > 3 && (
        <button
          onClick={() => setExpanded(!expanded)}
          style={{
            marginTop: 6, padding: "5px 10px", border: "none",
            background: "none", color: "var(--accent)", cursor: "pointer", fontSize: 12,
          }}
        >
          {expanded ? "Show less" : `Show ${results.length - 3} more`}
        </button>
      )}
    </div>
  );
}

function JobCard({ job }: { job: JobResult & { rating?: number; companySize?: string } }) {
  return (
    <a href={job.url} target="_blank" rel="noopener noreferrer"
      style={{
        display: "block", padding: "12px 14px", borderRadius: 9,
        background: "var(--bg3)", border: "1px solid var(--border)",
        textDecoration: "none", color: "inherit",
        transition: "border-color 0.15s",
      }}
      onMouseEnter={e => (e.currentTarget as HTMLElement).style.borderColor = "var(--accent)"}
      onMouseLeave={e => (e.currentTarget as HTMLElement).style.borderColor = "var(--border)"}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8, flexWrap: "wrap" }}>
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>{job.title}</div>
          <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 2 }}>
            {job.company} · {job.location}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: "flex-end" }}>
          <span style={{
            fontSize: 11, padding: "2px 8px", borderRadius: 20,
            background: "var(--accent-subtle)", color: "var(--accent)",
            fontWeight: 500, whiteSpace: "nowrap",
          }}>
            {job.salary}
          </span>
          <span style={{
            fontSize: 10, padding: "2px 7px", borderRadius: 20,
            background: job.remote ? "rgba(34,197,94,0.1)" : "var(--bg2)",
            color: job.remote ? "var(--green)" : "var(--text3)",
          }}>
            {job.remote ? "Remote" : job.type}
          </span>
        </div>
      </div>
      <div style={{ fontSize: 11, color: "var(--text2)", marginTop: 6, lineHeight: 1.5,
        overflow: "hidden", textOverflow: "ellipsis",
        display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>
        {job.description}
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 8 }}>
        <span style={{ fontSize: 10, color: "var(--text3)" }}>
          via {job.portal} · {formatDistanceToNow(new Date(job.postedAt || Date.now()), { addSuffix: true })}
        </span>
        <span style={{ fontSize: 11, color: "var(--accent)", display: "flex", alignItems: "center", gap: 3 }}>
          Apply <ExternalLink size={11} />
        </span>
      </div>
    </a>
  );
}

function JobResults({ jobs }: { jobs: JobResult[] }) {
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? jobs : jobs.slice(0, 3);

  return (
    <div style={{ marginTop: 12, borderTop: "1px solid var(--border)", paddingTop: 12 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
        <Briefcase size={13} style={{ color: "var(--accent)" }} />
        <span style={{ fontSize: 12, fontWeight: 500, color: "var(--text2)" }}>
          {jobs.length} job listings found
        </span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {shown.map((j, i) => <JobCard key={j.id || i} job={j as JobResult & { rating?: number }} />)}
      </div>
      {jobs.length > 3 && (
        <button
          onClick={() => setExpanded(!expanded)}
          style={{ marginTop: 8, padding: "5px 10px", border: "none",
            background: "none", color: "var(--accent)", cursor: "pointer", fontSize: 12 }}
        >
          {expanded ? "Show less" : `Show ${jobs.length - 3} more jobs`}
        </button>
      )}
    </div>
  );
}

export function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";

  if (isUser) {
    return (
      <div className="animate-fade-in" style={{ display: "flex", justifyContent: "flex-end", marginBottom: 16 }}>
        <div style={{
          maxWidth: "72%", padding: "10px 14px", borderRadius: 14, borderBottomRightRadius: 4,
          background: "var(--accent)", color: "#000", fontSize: 14, lineHeight: 1.6,
          fontWeight: 500,
        }}>
          {message.content}
        </div>
      </div>
    );
  }

  const text = message.content;

  return (
    <div className="animate-fade-in" style={{ display: "flex", gap: 10, marginBottom: 16, alignItems: "flex-start" }}>
      {/* Avatar */}
      <div style={{
        width: 28, height: 28, borderRadius: 8, flexShrink: 0, marginTop: 2,
        background: "linear-gradient(135deg, var(--accent), var(--purple))",
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: 13, fontWeight: 700, color: "#000",
      }}>
        J
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        {/* Tool calls */}
        {message.toolCalls?.map(tc => <ToolCallBadge key={tc.id} tc={tc} />)}

        {/* Main content */}
        {text && (
          <div style={{
            padding: "10px 14px", borderRadius: 14, borderTopLeftRadius: 4,
            background: "var(--bg3)", border: "1px solid var(--border)",
            position: "relative",
          }}>
            <div className="prose" style={{ fontSize: 14 }}>
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {text}
              </ReactMarkdown>
            </div>
            <div style={{
              display: "flex", alignItems: "center", justifyContent: "space-between",
              marginTop: 8, paddingTop: 6, borderTop: "1px solid var(--border)",
            }}>
              <div style={{ display: "flex", gap: 12, fontSize: 11, color: "var(--text3)" }}>
                {message.model && <span>{message.model.split("-").slice(0, 3).join("-")}</span>}
                {message.latencyMs && <span>{message.latencyMs}ms</span>}
                {message.tokens && <span>{message.tokens} tokens</span>}
              </div>
              <CopyBtn text={text} />
            </div>
          </div>
        )}

        {/* Search results */}
        {message.sources && message.sources.length > 0 && (
          <SearchResults results={message.sources} />
        )}

        {/* Job results */}
        {message.jobResults && message.jobResults.length > 0 && (
          <JobResults jobs={message.jobResults} />
        )}
      </div>
    </div>
  );
}

export function TypingIndicator() {
  return (
    <div className="animate-fade-in" style={{ display: "flex", gap: 10, marginBottom: 16, alignItems: "flex-start" }}>
      <div style={{
        width: 28, height: 28, borderRadius: 8, flexShrink: 0,
        background: "linear-gradient(135deg, var(--accent), var(--purple))",
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: 13, fontWeight: 700, color: "#000",
      }}>J</div>
      <div style={{
        padding: "12px 16px", borderRadius: 14, borderTopLeftRadius: 4,
        background: "var(--bg3)", border: "1px solid var(--border)",
        display: "flex", gap: 5, alignItems: "center",
      }}>
        {[0, 0.2, 0.4].map((d, i) => (
          <div key={i} style={{
            width: 7, height: 7, borderRadius: "50%",
            background: "var(--accent)",
            animation: `bounce 1.2s ${d}s ease-in-out infinite`,
          }} />
        ))}
      </div>
    </div>
  );
}
