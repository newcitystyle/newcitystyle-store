"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Status = "checking" | "ready" | "enabled" | "blocked" | "unsupported" | "error";

function base64UrlToBytes(value: string) {
  const padding = "=".repeat((4 - value.length % 4) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
}

export default function NcsOwnerBillNotifications() {
  const [status, setStatus] = useState<Status>("checking");
  const [message, setMessage] = useState("Checking this phone's notification connection…");
  const [devices, setDevices] = useState(0);
  const [testSending, setTestSending] = useState(false);
  const publicKey = process.env.NEXT_PUBLIC_NCS_VAPID_PUBLIC_KEY?.trim() || "";

  const refresh = useCallback(async () => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window) || !publicKey) {
      setStatus("unsupported");
      setMessage("Push setup is unavailable until the browser and VAPID configuration are ready.");
      return;
    }
    if (Notification.permission === "denied") {
      setStatus("blocked");
      setMessage("Notifications are blocked for this site. Allow them in Chrome site settings.");
      return;
    }
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) { setStatus("error"); setMessage("Owner session expired. Sign in again."); return; }
      const response = await fetch("/api/admin/owner-bill-push", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || "Unable to check push status.");
      setDevices(Number(result.devices || 0));
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (subscription && result.enabled) {
        setStatus("enabled");
        setMessage("This device is connected. Confirmed web bills will alert the owner.");
      } else {
        setStatus("ready");
        setMessage("Connect this phone once. New confirmed web bills will then arrive as push alerts.");
      }
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Push status check failed.");
    }
  }, [publicKey]);

  useEffect(() => { void refresh(); }, [refresh]);

  async function enable() {
    try {
      setStatus("checking");
      setMessage("Connecting this phone securely…");
      const permission = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus(permission === "denied" ? "blocked" : "ready");
        setMessage("Notification permission was not granted.");
        return;
      }
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Owner session expired. Sign in again.");
      const registration = await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64UrlToBytes(publicKey) });
      }
      const response = await fetch("/api/admin/owner-bill-push", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: "subscribe", subscription: subscription.toJSON() }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || "Unable to save this phone subscription.");
      setStatus("enabled");
      setDevices((n) => Math.max(1, n));
      setMessage("OWNER ALERTS LIVE • This phone is connected for confirmed web bills.");
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Unable to enable owner alerts.");
    }
  }

  async function sendLocalDisplayTest() {
    try {
      setMessage("Testing this phone's local notification display…");
      if (!("serviceWorker" in navigator) || !("Notification" in window)) {
        throw new Error("This browser does not support service-worker notifications.");
      }
      if (Notification.permission !== "granted") {
        throw new Error("Notification permission is not granted for this site.");
      }
      const registration = await navigator.serviceWorker.ready;
      await registration.showNotification("NEW CITY STYLE • LOCAL TEST", {
        body: "Local display test only. Remote push service was not used. No bill was created.",
        icon: "/icons/icon-192.png",
        badge: "/icons/icon-192.png",
        tag: "ncs-owner-local-display-test",
        renotify: true,
        requireInteraction: true,
        silent: false,
        vibrate: [250, 120, 250],
        timestamp: Date.now(),
        data: { url: "/admin/dashboard?owner-local-test=1" },
      });
      setMessage("LOCAL DISPLAY TEST requested from this phone's service worker. If it appears, local notification display works; remote push reception remains a separate test.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Local notification display test failed.");
    }
  }

  async function sendTestAlert() {
    try {
      setTestSending(true);
      setMessage("Sending a no-bill test notification to this phone…");
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Owner session expired. Sign in again.");
      const response = await fetch("/api/admin/owner-bill-push", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: "test-push" }),
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || "Test notification failed.");
      if (Number(result.sent || 0) > 0) {
        setMessage("Test push accepted by the push service. Check your Vivo notification tray. No bill was created.");
      } else {
        setMessage(result.reason || "No active phone subscription was found.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to send test notification.");
    } finally {
      setTestSending(false);
    }
  }

  return (
    <section aria-label="Owner bill notifications" style={{ position: "relative", overflow: "hidden", margin: "0 0 18px", padding: "20px clamp(16px,2vw,24px)", borderRadius: 22, border: "1px solid rgba(212,175,55,.55)", color: "#fff", background: "radial-gradient(circle at 92% 0%,rgba(212,175,55,.24),transparent 34%),linear-gradient(135deg,#061a43 0%,#0a2e73 58%,#10214b 100%)", boxShadow: "0 18px 42px rgba(10,46,115,.22)" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div aria-hidden="true" style={{ width: 44, height: 44, borderRadius: 15, display: "grid", placeItems: "center", color: "#0a2e73", fontSize: 22, background: "linear-gradient(135deg,#f8e6a0,#d4af37)", boxShadow: "0 7px 22px rgba(212,175,55,.25)" }}>♢</div>
          <div><div style={{ color: "#e8ce7a", fontSize: 10, fontWeight: 900, letterSpacing: "1.7px" }}>NCS • OWNER SECURITY CHANNEL</div><h2 style={{ margin: "3px 0 0", fontSize: "clamp(18px,2vw,23px)", letterSpacing: "-.3px" }}>Instant Bill Alerts</h2></div>
        </div>
        <span style={{ border: "1px solid rgba(212,175,55,.5)", borderRadius: 999, padding: "7px 11px", color: status === "enabled" ? "#a8f5cf" : "#f5df9b", background: "rgba(255,255,255,.07)", fontSize: 10, fontWeight: 900, letterSpacing: 1 }}>{status === "enabled" ? "● LIVE" : status === "checking" ? "CONNECTING" : status.toUpperCase()}</span>
      </div>
      <p style={{ margin: "13px 0 15px", maxWidth: 760, color: "rgba(255,255,255,.78)", fontSize: 13, lineHeight: 1.65 }}>{message}</p>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        {status !== "enabled" && <button type="button" onClick={enable} disabled={status === "checking"} style={{ border: 0, borderRadius: 12, padding: "12px 17px", color: "#09204d", background: "linear-gradient(100deg,#f4df9a,#d4af37)", fontWeight: 950, letterSpacing: ".5px", cursor: "pointer", boxShadow: "0 8px 22px rgba(212,175,55,.2)" }}>ENABLE PHONE ALERTS</button>}
        {status === "enabled" && <button type="button" onClick={() => void sendTestAlert()} disabled={testSending} style={{ border: "1px solid rgba(212,175,55,.65)", borderRadius: 12, padding: "11px 14px", color: "#f4df9a", background: "rgba(212,175,55,.12)", fontWeight: 850, cursor: testSending ? "wait" : "pointer", opacity: testSending ? .65 : 1 }}>{testSending ? "SENDING TEST…" : "TEST PHONE ALERT"}</button>}
        {status === "enabled" && <button type="button" onClick={() => void sendLocalDisplayTest()} style={{ border: "1px solid rgba(255,255,255,.3)", borderRadius: 12, padding: "11px 14px", color: "#fff", background: "rgba(255,255,255,.08)", fontWeight: 800, cursor: "pointer" }}>LOCAL DISPLAY TEST</button>}
        {status === "enabled" && <span style={{ color: "#f4df9a", fontSize: 12, fontWeight: 800 }}>✓ {devices} owner device(s) connected</span>}
        <button type="button" onClick={() => void refresh()} style={{ border: "1px solid rgba(255,255,255,.25)", borderRadius: 12, padding: "11px 14px", color: "#fff", background: "rgba(255,255,255,.07)", fontWeight: 750, cursor: "pointer" }}>Refresh status</button>
      </div>
      <div style={{ marginTop: 15, paddingTop: 13, borderTop: "1px solid rgba(255,255,255,.13)", display: "flex", flexWrap: "wrap", gap: "8px 18px", color: "rgba(255,255,255,.68)", fontSize: 11 }}>
        <span>✓ Confirmed bills only</span><span>✓ Bill total & payment</span><span>✓ Tracked profit / loss</span><span>✓ Owner-only secure channel</span>
      </div>
    </section>
  );
}
