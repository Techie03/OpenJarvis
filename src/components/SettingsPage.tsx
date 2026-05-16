"use client";
import { useState, useEffect } from "react";
import { useStore } from "@/lib/store";
import { GROQ_MODELS } from "@/lib/models";
import { Check, Eye, EyeOff, ExternalLink, Loader2, Save } from "lucide-react";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 28 }}>
      <div style={{
        fontSize: 11, fontWeight: 600, color: "var(--text3)",
        letterSpacing: 1, textTransform: "uppercase", marginBottom: 14,
        paddingBottom: 8, borderBottom: "1px solid var(--border)",
      }}>
        {title}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {children}
      </div>
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label style={{ fontSize: 13, fontWeight: 500, color: "var(--text2)", display: "block", marginBottom: 6 }}>
        {label}
      </label>
      {children}
      {hint && <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 5 }}>{hint}</div>}
    </div>
  );
}

export function SettingsPage() {
  const { settings, updateSettings } = useStore();
  const [showGroq, setShowGroq] = useState(false);
  const [showTavily, setShowTavily] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<"ok" | "fail" | null>(null);
  const [saved, setSaved] = useState(false);

  const [local, setLocal] = useState({ ...settings });

  useEffect(() => { setLocal({ ...settings }); }, [settings]);

  const save = () => {
    updateSettings(local);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const testGroqKey = async () => {
    if (!local.groqApiKey) return;
    setTesting(true); setTestResult(null);
    try {
      const res = await fetch("/api/models", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: local.groqApiKey }),
      });
      const d = await res.json();
      setTestResult(d.models?.length > 0 ? "ok" : "fail");
    } catch { setTestResult("fail"); }
    finally { setTesting(false); }
  };

  const inputStyle: React.CSSProperties = {
    width: "100%", padding: "9px 12px",
    background: "var(--bg3)", border: "1px solid var(--border)",
    borderRadius: 9, color: "var(--text)", fontSize: 13, outline: "none",
    fontFamily: "inherit",
  };

  return (
    <div style={{ height: "100%", overflowY: "auto", padding: "24px 20px" }}>
      <div style={{ maxWidth: 680, margin: "0 auto" }}>
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>
            <span className="gradient-text">Settings</span>
          </h1>
          <p style={{ color: "var(--text2)", fontSize: 13 }}>Configure Jarvis to your preferences</p>
        </div>


        <Section title="Model">
          <Field label="Active Model" hint="All models run on Groq's ultra-fast LPU inference hardware.">
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {GROQ_MODELS.map(m => {
                const active = local.model === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => setLocal({ ...local, model: m.id })}
                    style={{
                      padding: "10px 12px", borderRadius: 9, textAlign: "left",
                      border: `1px solid ${active ? "var(--accent)" : "var(--border)"}`,
                      background: active ? "var(--accent-subtle)" : "var(--bg3)",
                      cursor: "pointer", transition: "all 0.15s",
                    }}
                  >
                    <div style={{ fontSize: 12, fontWeight: 600, color: active ? "var(--accent)" : "var(--text)" }}>{m.label}</div>
                    <div style={{ fontSize: 10, color: "var(--text3)", marginTop: 2 }}>
                      {(m.ctx / 1000).toFixed(0)}k ctx · {m.speed}
                    </div>
                  </button>
                );
              })}
            </div>
          </Field>
        </Section>

        <Section title="Generation">
          <Field label={`Temperature: ${local.temperature}`} hint="Higher = more creative, lower = more deterministic">
            <input
              type="range" min={0} max={1} step={0.05}
              value={local.temperature}
              onChange={e => setLocal({ ...local, temperature: parseFloat(e.target.value) })}
              style={{ width: "100%", accentColor: "var(--accent)" }}
            />
          </Field>
          <Field label={`Max Tokens: ${local.maxTokens.toLocaleString()}`} hint="Maximum tokens per response">
            <input
              type="range" min={512} max={8192} step={256}
              value={local.maxTokens}
              onChange={e => setLocal({ ...local, maxTokens: parseInt(e.target.value) })}
              style={{ width: "100%", accentColor: "var(--accent)" }}
            />
          </Field>
        </Section>

        <Section title="System Prompt">
          <Field label="System Prompt" hint="Defines Jarvis's personality and capabilities for every conversation.">
            <textarea
              value={local.systemPrompt}
              onChange={e => setLocal({ ...local, systemPrompt: e.target.value })}
              rows={5}
              style={{ ...inputStyle, resize: "vertical", lineHeight: 1.6 }}
            />
          </Field>
        </Section>

        <Section title="Features">
          {[
            { key: "ttsEnabled", label: "Text-to-Speech", hint: "Read AI responses aloud using browser speech synthesis" },
            { key: "streamingEnabled", label: "Response Streaming", hint: "Stream tokens as they are generated (recommended)" },
          ].map(({ key, label, hint }) => (
            <Field key={key} label={label} hint={hint}>
              <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={local[key as keyof typeof local] as boolean}
                  onChange={e => setLocal({ ...local, [key]: e.target.checked })}
                  style={{ accentColor: "var(--accent)", width: 15, height: 15 }}
                />
                <span style={{ fontSize: 13, color: "var(--text2)" }}>{label}</span>
              </label>
            </Field>
          ))}
        </Section>

        {/* Save */}
        <button
          onClick={save}
          style={{
            display: "flex", alignItems: "center", gap: 6,
            padding: "11px 24px", borderRadius: 10, border: "none",
            background: saved ? "var(--green)" : "var(--accent)",
            color: "#000", fontWeight: 700, fontSize: 14, cursor: "pointer",
            transition: "background 0.2s",
          }}
        >
          {saved ? <><Check size={15} /> Saved!</> : <><Save size={15} /> Save Settings</>}
        </button>
      </div>
    </div>
  );
}
