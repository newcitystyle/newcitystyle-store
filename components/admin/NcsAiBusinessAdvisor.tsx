"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

type Snapshot = {
  todaySales: number;
  monthSales: number;
  todayProfit: number;
  margin: number;
  grossProfit30d: number;
  profitMargin30d: number;
  receivables: number;
  payables: number;
  lowStockProducts: number;
  pendingOrders: number;
  monthExpenses: number;
  monthPurchases: number;
  trackedBills: number;
};

const suggestions = [
  "Create today’s business action plan",
  "How is the business performing today?",
  "Give me three ways to increase sales",
  "What should I do about inventory?",
  "How can I reduce outstanding dues?",
];

export default function NcsAiBusinessAdvisor({ snapshot }: { snapshot: Snapshot }) {
  const [question, setQuestion] = useState(suggestions[0]);
  const [answer, setAnswer] = useState("");
  const [mode, setMode] = useState<"idle" | "loading" | "ai" | "smart-fallback" | "error">("idle");
  const [error, setError] = useState("");

  async function askAdvisor(nextQuestion = question) {
    const clean = nextQuestion.trim();
    if (!clean || mode === "loading") return;
    setQuestion(clean);
    setMode("loading");
    setError("");
    setAnswer("");
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Admin session unavailable. Please sign in again.");
      const response = await fetch("/api/ai-business-advisor", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ question: clean, snapshot }),
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "AI Advisor is unavailable.");
      setAnswer(result.answer);
      setMode(result.mode === "ai" ? "ai" : "smart-fallback");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to get business insight.");
      setMode("error");
    }
  }

  return (
    <section style={{ margin: "18px 0", padding: "22px", borderRadius: 22, border: "1px solid #dce6f5", background: "linear-gradient(135deg,#071d45 0%,#0a2e73 52%,#145b72 100%)", color: "#fff", boxShadow: "0 16px 38px rgba(10,46,115,.16)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "flex-start", flexWrap: "wrap" }}>
        <div>
          <span style={{ color: "#f1d98b", fontSize: 10, fontWeight: 900, letterSpacing: 1.7 }}>NCS INTELLIGENCE • OWNER EDITION</span>
          <h2 style={{ margin: "7px 0 4px", fontSize: "clamp(20px,2vw,27px)", fontWeight: 900 }}>AI Business Advisor</h2>
          <p style={{ margin: 0, maxWidth: 680, color: "#d5e4ff", fontSize: 12, lineHeight: 1.6 }}>Get a practical daily action plan from recorded sales, profit, inventory, customer dues, supplier payables, and pending orders.</p>
        </div>
        <span style={{ border: "1px solid rgba(255,255,255,.24)", borderRadius: 99, padding: "7px 11px", color: "#d8fbe8", fontSize: 10, fontWeight: 800 }}>READ-ONLY • NO BILL CHANGES</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(125px,1fr))", gap: 9, margin: "18px 0" }}>
        {[
          ["TODAY SALES", snapshot.todaySales],
          ["MONTH SALES", snapshot.monthSales],
          ["TODAY GROSS PROFIT", snapshot.todayProfit],
          ["30D GROSS PROFIT", snapshot.grossProfit30d],
          ["30D PROFIT MARGIN", snapshot.profitMargin30d, "percent"],
          ["CUSTOMER DUES", snapshot.receivables],
          ["SUPPLIER PAYABLE", snapshot.payables],
          ["LOW STOCK", snapshot.lowStockProducts],
          ["PENDING ORDERS", snapshot.pendingOrders],
          ["TRACKED BILLS", snapshot.trackedBills],
        ].map(([label, value, unit]) => (
          <div key={String(label)} style={{ padding: "12px", borderRadius: 13, background: "rgba(255,255,255,.09)", border: "1px solid rgba(255,255,255,.12)" }}>
            <small style={{ display: "block", color: "#c3d5f5", fontSize: 9, fontWeight: 850, letterSpacing: .7 }}>{label}</small>
            <strong style={{ display: "block", marginTop: 5, fontSize: 17, color: "#fff" }}>{label === "LOW STOCK" || label === "PENDING ORDERS" || label === "TRACKED BILLS" ? Number(value).toLocaleString("en-IN") : unit === "percent" ? `${Number(value).toFixed(1)}%` : `₹${Number(value).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`}</strong>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
        {suggestions.map((item) => (
          <button key={item} type="button" onClick={() => askAdvisor(item)} disabled={mode === "loading"} style={{ border: "1px solid rgba(255,255,255,.22)", borderRadius: 99, padding: "8px 12px", color: "#fff", background: "rgba(255,255,255,.09)", fontSize: 11, cursor: "pointer" }}>{item}</button>
        ))}
      </div>
      <form onSubmit={(event) => { event.preventDefault(); void askAdvisor(); }} style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <input value={question} onChange={(event) => setQuestion(event.target.value)} maxLength={500} placeholder="Ask anything about your business..." style={{ flex: "1 1 280px", minWidth: 0, border: "1px solid rgba(255,255,255,.3)", borderRadius: 12, padding: "12px 14px", background: "#fff", color: "#172b4d", fontSize: 13 }} />
        <button type="submit" disabled={mode === "loading" || !question.trim()} style={{ border: 0, borderRadius: 12, padding: "12px 20px", background: "linear-gradient(135deg,#d4af37,#f1d98b)", color: "#172b4d", fontWeight: 900, cursor: "pointer" }}>{mode === "loading" ? "Analyzing..." : "Ask AI →"}</button>
      </form>
      {answer && <div style={{ position: "relative", marginTop: 14, padding: "16px 48px 16px 16px", borderRadius: 14, background: "rgba(255,255,255,.11)", border: "1px solid rgba(255,255,255,.16)", whiteSpace: "pre-wrap", color: "#fff", fontSize: 13, lineHeight: 1.75 }}><button type="button" onClick={() => { setAnswer(""); setMode("idle"); setError(""); }} aria-label="Close business insight" title="Close insight" style={{ position: "absolute", top: 10, right: 10, width: 30, height: 30, borderRadius: 9, border: "1px solid rgba(255,255,255,.25)", background: "rgba(255,255,255,.12)", color: "#fff", fontSize: 18, cursor: "pointer" }}>×</button><strong style={{ display: "block", marginBottom: 7, color: "#f1d98b" }}>BUSINESS INSIGHT {mode === "ai" ? "• AI" : "• SMART ANALYSIS"}</strong>{answer}</div>}
      {error && <p role="alert" style={{ margin: "12px 0 0", color: "#ffe0e0", fontSize: 12 }}>{error}</p>}
      <div style={{ marginTop: 13, padding: "10px 12px", borderRadius: 12, background: "rgba(255,255,255,.08)", border: "1px solid rgba(255,255,255,.12)", color: "#d5e4ff", fontSize: 10, lineHeight: 1.6 }}>
        <strong style={{ color: "#f1d98b" }}>BUSINESS BRAIN SNAPSHOT</strong>
        <span style={{ display: "block", marginTop: 3 }}>Uses the dashboard's currently loaded figures: sales, registered gross profit, margin, receivables, payables, low stock, pending orders and tracked bills. Missing or untracked records are not estimated.</span>
      </div>
      <p style={{ margin: "12px 0 0", color: "#b8cbea", fontSize: 9 }}>Suggestions only. AI never changes bills, inventory, payments, or dues. Insights are based only on the available recorded data.</p>
    </section>
  );
}
