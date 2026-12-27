"use client";

type DailyPoint = { day: number; amount: number };

function currency(value: number) {
  return "₹" + Math.round(value).toLocaleString("en-IN");
}

export default function NcsSalesForecastEngine({
  points,
  elapsedDays,
  monthDays,
  monthLabel,
}: {
  points: DailyPoint[];
  elapsedDays: number;
  monthDays: number;
  monthLabel: string;
}) {
  const completedDays = Math.max(0, Math.min(elapsedDays - 1, points.length));
  const completed = points.slice(0, completedDays);
  const actualMtd = points.slice(0, elapsedDays).reduce((sum, point) => sum + Math.max(0, point.amount), 0);
  const recent = completed.slice(Math.max(0, completed.length - 7));
  const recentAverage = recent.length ? recent.reduce((sum, point) => sum + Math.max(0, point.amount), 0) / recent.length : 0;
  const monthAverage = completed.length ? completed.reduce((sum, point) => sum + Math.max(0, point.amount), 0) / completed.length : 0;
  const dailyRunRate = recent.length >= 3 ? recentAverage * 0.6 + monthAverage * 0.4 : monthAverage;
  const remainingDays = Math.max(0, monthDays - elapsedDays);
  const projectedTotal = actualMtd + dailyRunRate * remainingDays;
  const low = actualMtd + dailyRunRate * 0.85 * remainingDays;
  const high = actualMtd + dailyRunRate * 1.15 * remainingDays;
  const ready = completed.length >= 7 && dailyRunRate > 0;

  return (
    <section aria-label="Sales forecast engine" style={{ margin: "0 0 18px", padding: "20px clamp(14px,2vw,24px)", borderRadius: 20, border: "1px solid #d8e4f4", background: "linear-gradient(125deg,#071d45 0%,#0a2e73 58%,#145b72 100%)", color: "#fff", boxShadow: "0 14px 32px rgba(10,46,115,.14)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <div>
          <span style={{ color: "#f1d98b", fontSize: 10, fontWeight: 900, letterSpacing: 1.5 }}>NCS INTELLIGENCE • FORECAST ENGINE V1</span>
          <h2 style={{ margin: "5px 0 3px", fontSize: "clamp(19px,2vw,25px)" }}>Sales Forecast · {monthLabel}</h2>
          <p style={{ margin: 0, color: "#c8d9f5", fontSize: 11 }}>A transparent run-rate projection from already-loaded daily net sales.</p>
        </div>
        <span style={{ border: "1px solid rgba(255,255,255,.22)", borderRadius: 99, padding: "7px 11px", color: ready ? "#b9f5d8" : "#ffe4a3", fontSize: 9, fontWeight: 900 }}>{ready ? "● ESTIMATE AVAILABLE" : "● WAITING FOR 7 COMPLETE DAYS"}</span>
      </div>
      {ready ? (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(145px,1fr))", gap: 10, marginTop: 17 }}>
            <div style={{ padding: 13, borderRadius: 13, background: "rgba(255,255,255,.10)", border: "1px solid rgba(255,255,255,.12)" }}><small style={{ color: "#c8d9f5", fontSize: 9, fontWeight: 850 }}>MONTH-TO-DATE SALES</small><strong style={{ display: "block", marginTop: 6, fontSize: 19 }}>{currency(actualMtd)}</strong></div>
            <div style={{ padding: 13, borderRadius: 13, background: "rgba(255,255,255,.10)", border: "1px solid rgba(255,255,255,.12)" }}><small style={{ color: "#c8d9f5", fontSize: 9, fontWeight: 850 }}>PROJECTED MONTH SALES</small><strong style={{ display: "block", marginTop: 6, fontSize: 19, color: "#f5d77c" }}>{currency(projectedTotal)}</strong></div>
            <div style={{ padding: 13, borderRadius: 13, background: "rgba(255,255,255,.10)", border: "1px solid rgba(255,255,255,.12)" }}><small style={{ color: "#c8d9f5", fontSize: 9, fontWeight: 850 }}>DAILY RUN RATE</small><strong style={{ display: "block", marginTop: 6, fontSize: 19 }}>{currency(dailyRunRate)}</strong></div>
            <div style={{ padding: 13, borderRadius: 13, background: "rgba(255,255,255,.10)", border: "1px solid rgba(255,255,255,.12)" }}><small style={{ color: "#c8d9f5", fontSize: 9, fontWeight: 850 }}>REMAINING DAYS</small><strong style={{ display: "block", marginTop: 6, fontSize: 19 }}>{remainingDays}</strong></div>
          </div>
          <div style={{ marginTop: 13, padding: "12px 14px", borderRadius: 12, background: "rgba(255,255,255,.08)", border: "1px solid rgba(255,255,255,.12)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", fontSize: 10, color: "#d5e4ff" }}><span>ESTIMATED RANGE (±15% on remaining run-rate)</span><strong style={{ color: "#fff" }}>{currency(low)} – {currency(high)}</strong></div>
            <div style={{ height: 7, borderRadius: 99, background: "rgba(255,255,255,.15)", marginTop: 10, overflow: "hidden" }}><div style={{ width: "100%", height: "100%", borderRadius: 99, background: "linear-gradient(90deg,#d4af37,#f4e2a5)" }} /></div>
          </div>
        </>
      ) : (
        <p style={{ margin: "16px 0 0", padding: 13, borderRadius: 12, background: "rgba(255,255,255,.08)", color: "#e2ebfa", fontSize: 12 }}>At least seven completed days of sales history are needed before showing a monthly projection. No forecast is invented from missing days.</p>
      )}
      <p style={{ margin: "12px 0 0", color: "#b8cbea", fontSize: 9, lineHeight: 1.6 }}>Planning estimate only — weighted 7-day and month-to-date average of completed calendar days. Actual sales may differ; this does not change bills, stock, payments or ledgers.</p>
    </section>
  );
}
