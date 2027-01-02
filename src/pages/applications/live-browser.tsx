import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Shimmer } from "@/components/redesign/ui";
import { ApiError } from "@/services/api";
import { fetchApplicationLiveView } from "@/services/job";

type LiveViewState =
  | "connecting"
  | "playing"
  | "paused"
  | "connected"
  | "diagnostic";

const STATUS_TEXT: Record<LiveViewState, string> = {
  connecting: "Connecting to the browser…",
  playing: "Browser frames are rendering.",
  paused: "The browser is paused.",
  connected: "Connected. Waiting for browser frames…",
  diagnostic: "The browser connection did not start rendering.",
};

function messageType(data: unknown): string | undefined {
  if (typeof data === "string") return data;
  if (data && typeof data === "object" && "type" in data) {
    const type = (data as { type?: unknown }).type;
    return typeof type === "string" ? type : undefined;
  }
  return undefined;
}

export function LiveBrowser({ applicationId, title }: { applicationId: string; title: string }) {
  const query = useQuery({
    queryKey: ["application-live-view", applicationId],
    queryFn: ({ signal }) => fetchApplicationLiveView(applicationId, signal),
    retry: false,
    refetchInterval: 5000,
  });
  const unavailable = query.error instanceof ApiError && query.error.status === 404;
  const url = query.data?.url;
  if (url && URL.canParse(url) && !unavailable) {
    const readOnlyURL = new URL(url);
    readOnlyURL.searchParams.set("readOnly", "true");
    return <BrowserFrame key={readOnlyURL.href} readOnlyURL={readOnlyURL.href} title={title} />;
  }
  if (query.isPending) {
    return (
      <div className="flex min-h-0 flex-1" aria-busy="true">
        <span role="status" className="sr-only">Loading browser view…</span>
        <Shimmer className="flex-1 rounded-none" />
      </div>
    );
  }
  return (
    <div className="grid min-h-0 flex-1 place-items-center p-4">
      <p className="ts-sm text-center text-grey-500" role="status">
        {unavailable ? "No active browser view yet." : "Couldn’t load the browser view. Retrying…"}
      </p>
    </div>
  );
}

function BrowserFrame({ readOnlyURL, title }: { readOnlyURL: string; title: string }) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [{ state, diagnostic }, setViewerStatus] = useState<{
    state: LiveViewState;
    diagnostic?: string;
  }>({ state: "connecting" });

  useEffect(() => {
    const expectedOrigin = new URL(readOnlyURL).origin;
    const handleMessage = (event: MessageEvent) => {
      if (
        event.origin !== expectedOrigin ||
        event.source !== frameRef.current?.contentWindow
      ) {
        return;
      }
      switch (messageType(event.data)) {
        case "KERNEL_PLAYING":
          setViewerStatus({ state: "playing" });
          break;
        case "KERNEL_PAUSED":
          setViewerStatus({ state: "paused" });
          break;
        case "KERNEL_CONNECTED":
          setViewerStatus((current) => current.state === "playing" ? current : { state: "connected" });
          break;
        case "KERNEL_CONNECTION_TIMEOUT": {
          const payload = event.data as {
            reason?: unknown;
            iceConnectionState?: unknown;
            connectionState?: unknown;
          };
          const diagnostic = [
            payload.reason,
            payload.iceConnectionState,
            payload.connectionState,
          ]
            .filter((value): value is string => typeof value === "string")
            .join(" · ");
          setViewerStatus({
            state: "diagnostic",
            diagnostic,
          });
          break;
        }
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [readOnlyURL]);

  return (
    <div className="relative flex min-h-0 flex-1">
      <iframe
        ref={frameRef}
        title={title}
        src={readOnlyURL}
        inert
        tabIndex={-1}
        allow="autoplay"
        className="pointer-events-none min-h-0 w-full flex-1 bg-black"
      />
      <p
        className={state === "playing" ? "sr-only" : "ts-xs absolute inset-x-3 bottom-3 mx-auto w-fit rounded-[8px] bg-grey-900 px-2 py-1 text-center text-white"}
        role="status"
      >
        {STATUS_TEXT[state]}{diagnostic && ` ${diagnostic}`}
      </p>
    </div>
  );
}
