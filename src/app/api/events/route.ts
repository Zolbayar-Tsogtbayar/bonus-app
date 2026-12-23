import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/api";
import { liveEvents, type LiveEvent } from "@/lib/events";

/** Server-Sent Events: pushes every bonus/member change to all open browsers. */
export async function GET(request: Request) {
  const me = await requireStaff();
  if (me instanceof NextResponse) return me;

  const encoder = new TextEncoder();
  let cleanup = () => {};

  const stream = new ReadableStream({
    start(controller) {
      const send = (chunk: string) => {
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          cleanup();
        }
      };
      const onEvent = (event: LiveEvent) => send(`data: ${JSON.stringify(event)}\n\n`);
      // Comment lines keep proxies from closing an idle connection.
      const heartbeat = setInterval(() => send(": ping\n\n"), 25_000);

      cleanup = () => {
        clearInterval(heartbeat);
        liveEvents.off("event", onEvent);
        try {
          controller.close();
        } catch {}
      };

      liveEvents.on("event", onEvent);
      request.signal.addEventListener("abort", () => cleanup());
      send("retry: 3000\n: connected\n\n");
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
