"use client";
import { useState } from "react";
import { useStore } from "@/lib/store";
import type { SearchResult } from "@/lib/types";
import { Search, ExternalLink, Globe, Loader2, Zap } from "lucide-react";

export function SearchPage() {
  const { settings, setLastSearchResults } = useStore();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [answer, setAnswer] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [source, setSource] = useState<string>("");
  const [searched, setSearched] = useState("");
  const [error, setError] = useState<string | null>(null);

  const doSearch = async (q?: string) => {
    const query_ = (q || query).trim();
    if (!query_) return;

    setLoading(true);
    setError(null);
    setSearched(query_);

    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: query_, apiKey: settings.tavilyApiKey, maxResults: 10 }),
      });
      const data = await res.json();
      setResults(data.results || []);
      setAnswer(data.answer || null);
      setSource(data.source || "");
      setLastSearchResults(data.results || []);
    } catch (err) {
      setError("Search failed. " + (err instanceof Error ? err.message : ""));
    } finally {
      setLoading(false);
    }
  };

  const SUGGESTIONS = [
    "Latest Groq AI news", "Best AI models 2025", "Remote software jobs",
    "Python async programming", "Next.js 15 features", "LLM benchmarks 2025",
  ];

  return (
    <div style={{ height: "100%", overflowY: "auto", padding: "24px 20px" }}>
      <div style={{ maxWidth: 760, margin: "0 auto" }}>
        {/* Header */}
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>
            <span className="gradient-text">Web Intelligence</span>
          </h1>
          <p style={{ color: "var(--text2)", fontSize: 13 }}>
            Real-time web search powered by {settings.tavilyApiKey ? "Tavily" : "DuckDuckGo"}
          </p>
        </div>

        {/* Search box */}
        <div style={{
          display: "flex", gap: 8, marginBottom: 20,
          background: "var(--bg3)", border: "1px solid var(--border)",
          borderRadius: 12, padding: "8px 8px 8px 16px",
        }}>
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === "Enter" && doSearch()}
            placeholder="Search anything — news, facts, people, events…"
            style={{
              flex: 1, background: "none", border: "none", outline: "none",
              color: "var(--text)", fontSize: 15, lineHeight: 1.4,
            }}
          />
          <button
            onClick={() => doSearch()}
            disabled={loading || !query.trim()}
            style={{
              display: "flex", alignItems: "center", gap: 6,
              padding: "8px 18px", borderRadius: 9, border: "none",
              background: query.trim() ? "var(--accent)" : "var(--bg2)",
              color: query.trim() ? "#000" : "var(--text3)",
              cursor: query.trim() ? "pointer" : "not-allowed",
              fontWeight: 600, fontSize: 14,
            }}
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
            {loading ? "Searching…" : "Search"}
          </button>
        </div>

        {/* Suggestions */}
        {!searched && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 28 }}>
            {SUGGESTIONS.map((s, i) => (
              <button
                key={i}
                onClick={() => { setQuery(s); doSearch(s); }}
                style={{
                  padding: "6px 12px", borderRadius: 20,
                  border: "1px solid var(--border)", background: "var(--bg3)",
                  color: "var(--text2)", cursor: "pointer", fontSize: 12,
                  transition: "all 0.15s",
                }}
                onMouseEnter={e => {
                  const el = e.currentTarget as HTMLElement;
                  el.style.borderColor = "var(--accent)"; el.style.color = "var(--accent)";
                }}
                onMouseLeave={e => {
                  const el = e.currentTarget as HTMLElement;
                  el.style.borderColor = "var(--border)"; el.style.color = "var(--text2)";
                }}
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Error */}
        {error && (
          <div style={{
            padding: "12px 16px", borderRadius: 10,
            background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)",
            color: "var(--red)", marginBottom: 16, fontSize: 13,
          }}>
            {error}
          </div>
        )}

        {/* Results */}
        {searched && !loading && (
          <div className="animate-fade-in">
            <div style={{
              display: "flex", alignItems: "center", gap: 8,
              marginBottom: 16, color: "var(--text2)", fontSize: 13,
            }}>
              <Globe size={14} />
              <span>
                {results.length} results for "<strong style={{ color: "var(--text)" }}>{searched}</strong>"
                {source && <span style={{ color: "var(--text3)", marginLeft: 6 }}>via {source}</span>}
              </span>
            </div>

            {/* AI Answer */}
            {answer && (
              <div style={{
                padding: "14px 16px", borderRadius: 10, marginBottom: 16,
                background: "var(--accent-subtle)", border: "1px solid rgba(0,212,255,0.2)",
              }}>
                <div style={{
                  display: "flex", alignItems: "center", gap: 6,
                  marginBottom: 8, fontSize: 12, fontWeight: 600, color: "var(--accent)",
                }}>
                  <Zap size={13} /> AI Summary
                </div>
                <p style={{ fontSize: 14, color: "var(--text)", lineHeight: 1.7 }}>{answer}</p>
              </div>
            )}

            {/* Result cards */}
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {results.map((r, i) => (
                <a
                  key={i}
                  href={r.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="animate-fade-in"
                  style={{
                    display: "block", padding: "14px 16px", borderRadius: 10,
                    background: "var(--bg3)", border: "1px solid var(--border)",
                    textDecoration: "none", color: "inherit",
                    transition: "border-color 0.15s",
                    animationDelay: `${i * 0.05}s`,
                  }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.borderColor = "var(--accent)"}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.borderColor = "var(--border)"}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 14, fontWeight: 600, color: "var(--accent)", lineHeight: 1.4, marginBottom: 4 }}>
                        {r.title}
                      </div>
                      <div style={{ fontSize: 12, color: "var(--text2)", lineHeight: 1.6 }}>
                        {r.content?.slice(0, 280)}
                        {r.content && r.content.length > 280 ? "…" : ""}
                      </div>
                      <div style={{ marginTop: 6, fontSize: 11, color: "var(--text3)" }}>
                        {r.url ? new URL(r.url).hostname : ""}
                        {r.publishedDate && ` · ${r.publishedDate}`}
                        {r.score && ` · Relevance: ${Math.round(r.score * 100)}%`}
                      </div>
                    </div>
                    <ExternalLink size={14} style={{ color: "var(--text3)", flexShrink: 0, marginTop: 2 }} />
                  </div>
                </a>
              ))}
            </div>

            {results.length === 0 && (
              <div style={{ textAlign: "center", padding: "40px 0", color: "var(--text3)" }}>
                No results found. Try a different query.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
