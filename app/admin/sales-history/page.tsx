"use client";

import OfflineSalesArchive from "./OfflineSalesArchive";
import OnlineLegacySalesHistory from "./OnlineLegacySalesHistory";

export default function SalesHistoryEntry() {
  const local =
    typeof window !== "undefined" &&
    (window.location.hostname === "127.0.0.1" ||
      window.location.hostname === "localhost");

  return local ? <OfflineSalesArchive /> : <OnlineLegacySalesHistory />;
}