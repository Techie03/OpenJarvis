"use client";
import { useState } from "react";
import { useStore } from "@/lib/store";
import type { JobResult } from "@/lib/types";
import {
  Briefcase, Search, MapPin, DollarSign, ExternalLink,
  Loader2, Filter, Globe, Star, Users, Clock
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

const PORTALS = [
  { name: "LinkedIn",     url: (t: string, l: string) => `https://linkedin.com/jobs/search/?keywords=${encodeURIComponent(t)}&location=${encodeURIComponent(l)}` },
  { name: "Indeed",       url: (t: string, l: string) => `https://indeed.com/jobs?q=${encodeURIComponent(t)}&l=${encodeURIComponent(l)}` },
  { name: "Glassdoor",    url: (t: string) => `https://glassdoor.com/Job/jobs.htm?suggestCount=0&typedKeyword=${encodeURIComponent(t)}` },
  { name: "ZipRecruiter", url: (t: string) => `https://ziprecruiter.com/jobs/search?search=${encodeURIComponent(t)}` },
  { name: "Dice",         url: (t: string) => `https://dice.com/jobs?q=${encodeURIComponent(t)}` },
  { name: "Wellfound",    url: (t: string) => `https://wellfound.com/jobs?keywords=${encodeURIComponent(t)}` },
  { name: "Remotive",     url: (t: string) => `https://remotive.com/remote-jobs?search=${encodeURIComponent(t)}` },
  { name: "AngelList",    url: (t: string) => `https://angel.co/jobs?keywords=${encodeURIComponent(t)}` },
];

const TYPES = ["", "full-time", "part-time", "contract", "remote", "internship"];

type ExtJob = JobResult & { rating?: number; companySize?: string; skills?: string[]; applicants?: number };

function JobCard({ job }: { job: ExtJob }) {
  return (
    <div
      className="animate-fade-in"
      style={{
        padding: "16px", borderRadius: 12,
        background: "var(--bg3)", border: "1px solid var(--border)",
        transition: "border-color 0.15s",
      }}
      onMouseEnter={e => (e.currentTarget as HTMLElement).style.borderColor = "var(--accent)"}
      onMouseLeave={e => (e.currentTarget as HTMLElement).style.borderColor = "var(--border)"}
    >
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 15, fontWeight: 600, color: "var(--text)", marginBottom: 3 }}>{job.title}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", fontSize: 12, color: "var(--text2)", marginBottom: 8 }}>
            <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <Briefcase size={11} />{job.company}
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <MapPin size={11} />{job.location}
            </span>
            {job.salary && (
              <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <DollarSign size={11} />{job.salary}
              </span>
            )}
          </div>
          <p style={{ fontSize: 12, color: "var(--text2)", lineHeight: 1.6, marginBottom: 10,
            overflow: "hidden", textOverflow: "ellipsis", display: "-webkit-box",
            WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>
            {job.description}
          </p>

          {job.skills && job.skills.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 10 }}>
              {job.skills.slice(0, 5).map((s, i) => (
                <span key={i} style={{
                  fontSize: 11, padding: "2px 8px", borderRadius: 20,
                  background: "var(--bg2)", color: "var(--text2)",
                  border: "1px solid var(--border)",
                }}>{s}</span>
              ))}
            </div>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 6, alignItems: "flex-end", flexShrink: 0 }}>
          <span style={{
            fontSize: 11, padding: "3px 10px", borderRadius: 20,
            background: "var(--accent-subtle)", color: "var(--accent)", fontWeight: 500,
          }}>{job.salary || "Competitive"}</span>
          <span style={{
            fontSize: 11, padding: "3px 10px", borderRadius: 20,
            background: job.remote ? "rgba(34,197,94,0.1)" : "var(--bg2)",
            color: job.remote ? "var(--green)" : "var(--text3)",
          }}>{job.remote ? "Remote ✓" : job.type}</span>
          {job.rating && (
            <span style={{ fontSize: 11, color: "var(--amber)", display: "flex", alignItems: "center", gap: 3 }}>
              <Star size={11} fill="currentColor" />{job.rating}
            </span>
          )}
        </div>
      </div>

      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        paddingTop: 10, borderTop: "1px solid var(--border)", flexWrap: "wrap", gap: 8,
      }}>
        <div style={{ display: "flex", gap: 12, fontSize: 11, color: "var(--text3)" }}>
          <span style={{ display: "flex", alignItems: "center", gap: 3 }}>
            <Globe size={11} />{job.portal}
          </span>
          {job.applicants && (
            <span style={{ display: "flex", alignItems: "center", gap: 3 }}>
              <Users size={11} />{job.applicants} applicants
            </span>
          )}
          {job.postedAt && (
            <span style={{ display: "flex", alignItems: "center", gap: 3 }}>
              <Clock size={11} />{formatDistanceToNow(new Date(job.postedAt), { addSuffix: true })}
            </span>
          )}
        </div>
        <a
          href={job.url}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "flex", alignItems: "center", gap: 5,
            padding: "6px 14px", borderRadius: 8,
            background: "var(--accent)", color: "#000",
            fontWeight: 600, fontSize: 12, textDecoration: "none",
            transition: "opacity 0.15s",
          }}
          onMouseEnter={e => (e.currentTarget as HTMLElement).style.opacity = "0.85"}
          onMouseLeave={e => (e.currentTarget as HTMLElement).style.opacity = "1"}
        >
          Apply Now <ExternalLink size={12} />
        </a>
      </div>
    </div>
  );
}

export function JobsPage() {
  const { setLastJobResults } = useStore();
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [skills, setSkills] = useState("");
  const [type, setType] = useState("");
  const [salary, setSalary] = useState("");
  const [remote, setRemote] = useState(false);
  const [loading, setLoading] = useState(false);
  const [jobs, setJobs] = useState<ExtJob[]>([]);
  const [portalLinks, setPortalLinks] = useState<{ name: string; url: string }[]>([]);
  const [searched, setSearched] = useState(false);
  const [selectedPortals, setSelectedPortals] = useState<string[]>(["LinkedIn", "Indeed"]);

  const togglePortal = (name: string) =>
    setSelectedPortals(p => p.includes(name) ? p.filter(x => x !== name) : [...p, name]);

  const search = async () => {
    if (!title.trim()) return;
    setLoading(true);
    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, location, skills, type, salary, remote }),
      });
      const data = await res.json();
      setJobs(data.jobs || []);
      setPortalLinks(data.portals || []);
      setLastJobResults(data.jobs || []);
      setSearched(true);
    } finally {
      setLoading(false);
    }
  };

  const autoApply = () => {
    if (!title.trim()) return;
    const opened: string[] = [];
    PORTALS.filter(p => selectedPortals.includes(p.name)).forEach((p, i) => {
      setTimeout(() => {
        const url = p.url(title, location);
        window.open(url, "_blank");
      }, i * 500);
      opened.push(p.name);
    });
    alert(`Opening ${opened.length} portals for "${title}" jobs. Good luck! 🚀`);
  };

  return (
    <div style={{ height: "100%", overflowY: "auto", padding: "24px 20px" }}>
      <div style={{ maxWidth: 820, margin: "0 auto" }}>
        {/* Header */}
        <div style={{ marginBottom: 20 }}>
          <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>
            <span className="gradient-text">Job Discovery</span>
          </h1>
          <p style={{ color: "var(--text2)", fontSize: 13 }}>
            Search across LinkedIn, Indeed, Glassdoor, Dice, Wellfound and more
          </p>
        </div>

        {/* Search form */}
        <div style={{
          background: "var(--bg3)", border: "1px solid var(--border)",
          borderRadius: 14, padding: 16, marginBottom: 20,
        }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 12 }}>
            {[
              { val: title, set: setTitle, placeholder: "Job title (e.g. Senior ML Engineer)", icon: <Briefcase size={13} /> },
              { val: location, set: setLocation, placeholder: "Location (e.g. San Francisco, CA)", icon: <MapPin size={13} /> },
              { val: skills, set: setSkills, placeholder: "Skills (e.g. Python, React, AWS)", icon: <Filter size={13} /> },
              { val: salary, set: setSalary, placeholder: "Salary range (e.g. $120k–$180k)", icon: <DollarSign size={13} /> },
            ].map(({ val, set, placeholder, icon }, i) => (
              <div key={i} style={{ position: "relative" }}>
                <div style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text3)" }}>
                  {icon}
                </div>
                <input
                  type="text" value={val} onChange={e => set(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && search()}
                  placeholder={placeholder}
                  style={{
                    width: "100%", padding: "9px 10px 9px 30px",
                    background: "var(--bg2)", border: "1px solid var(--border)",
                    borderRadius: 9, color: "var(--text)", fontSize: 13, outline: "none",
                  }}
                />
              </div>
            ))}
          </div>

          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginBottom: 12 }}>
            <select
              value={type} onChange={e => setType(e.target.value)}
              style={{
                padding: "8px 12px", background: "var(--bg2)", border: "1px solid var(--border)",
                borderRadius: 9, color: "var(--text)", fontSize: 13, outline: "none",
              }}
            >
              {TYPES.map(t => <option key={t} value={t}>{t || "Any type"}</option>)}
            </select>

            <label style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer", fontSize: 13, color: "var(--text2)" }}>
              <input type="checkbox" checked={remote} onChange={e => setRemote(e.target.checked)}
                style={{ accentColor: "var(--accent)", width: 14, height: 14 }} />
              Remote only
            </label>

            <div style={{ flex: 1 }} />

            <button
              onClick={autoApply}
              style={{
                padding: "9px 16px", borderRadius: 9,
                border: "1px solid var(--border)", background: "none",
                color: "var(--text2)", cursor: "pointer", fontSize: 13,
                transition: "all 0.15s",
              }}
              onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = "var(--green)"; el.style.color = "var(--green)"; }}
              onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = "var(--border)"; el.style.color = "var(--text2)"; }}
            >
              🚀 Auto-Apply to Portals
            </button>

            <button
              onClick={search}
              disabled={!title.trim() || loading}
              style={{
                display: "flex", alignItems: "center", gap: 6,
                padding: "9px 20px", borderRadius: 9, border: "none",
                background: title.trim() ? "var(--accent)" : "var(--bg2)",
                color: title.trim() ? "#000" : "var(--text3)",
                cursor: title.trim() ? "pointer" : "not-allowed",
                fontWeight: 600, fontSize: 13,
              }}
            >
              {loading ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />}
              {loading ? "Searching…" : "Find Jobs"}
            </button>
          </div>

          {/* Portal selector */}
          <div>
            <div style={{ fontSize: 11, color: "var(--text3)", marginBottom: 8, letterSpacing: 0.5, textTransform: "uppercase" }}>
              Portals for Auto-Apply
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {PORTALS.map(p => {
                const active = selectedPortals.includes(p.name);
                return (
                  <button
                    key={p.name}
                    onClick={() => togglePortal(p.name)}
                    style={{
                      padding: "4px 12px", borderRadius: 20, fontSize: 12,
                      border: `1px solid ${active ? "var(--accent)" : "var(--border)"}`,
                      background: active ? "var(--accent-subtle)" : "none",
                      color: active ? "var(--accent)" : "var(--text3)",
                      cursor: "pointer", transition: "all 0.15s",
                    }}
                  >
                    {p.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Portal quick links */}
        {portalLinks.length > 0 && (
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 12, color: "var(--text3)", marginBottom: 8 }}>Quick links:</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {portalLinks.map((p, i) => (
                <a key={i} href={p.url} target="_blank" rel="noopener noreferrer"
                  style={{
                    padding: "5px 12px", borderRadius: 20,
                    background: "var(--bg3)", border: "1px solid var(--border)",
                    color: "var(--text2)", fontSize: 12, textDecoration: "none",
                    display: "flex", alignItems: "center", gap: 4, transition: "all 0.15s",
                  }}
                  onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = "var(--accent)"; el.style.color = "var(--accent)"; }}
                  onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = "var(--border)"; el.style.color = "var(--text2)"; }}
                >
                  {p.name} <ExternalLink size={10} />
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Results */}
        {searched && (
          <div>
            <div style={{ fontSize: 13, color: "var(--text2)", marginBottom: 14 }}>
              Found <strong style={{ color: "var(--text)" }}>{jobs.length}</strong> positions
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {jobs.map((j, i) => (
                <div key={j.id || i} style={{ animationDelay: `${i * 0.05}s` }}>
                  <JobCard job={j} />
                </div>
              ))}
            </div>
          </div>
        )}

        {!searched && (
          <div style={{ textAlign: "center", paddingTop: 40, color: "var(--text3)" }}>
            <Briefcase size={40} style={{ margin: "0 auto 12px", opacity: 0.3 }} />
            <p>Enter a job title and hit Find Jobs to discover opportunities</p>
          </div>
        )}
      </div>
    </div>
  );
}
