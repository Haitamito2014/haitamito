"use client";
import { useEffect, useState } from "react";
import { InvitationView } from "@/templates/shared/InvitationView";
import type { InvitationData } from "@/templates/types";

export function LiveFrame() {
  const [data, setData] = useState<InvitationData | null>(null);
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.data?.type === "invitation-preview") setData(e.data.data as InvitationData);
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: "invitation-frame-ready" }, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, []);
  return data && <InvitationView data={data} mode="preview" startOpen />;
}
