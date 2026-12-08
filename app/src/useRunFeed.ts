import { useEffect, useState } from "react";
import { wsUrl } from "./api";
import { emptyRunUiState, foldMessage, type RunUiState } from "./reducer";
import type { ServerMessage } from "./types";

/** Live WS feed folded into UI state; capped auto-reconnect with backoff. */
export function useRunFeed(): RunUiState {
  const [state, setState] = useState<RunUiState>(emptyRunUiState);
  useEffect(() => {
    let disposed = false;
    let socket: WebSocket | null = null;
    let attempts = 0;
    const connect = () => {
      if (disposed) return;
      socket = new WebSocket(wsUrl());
      socket.onmessage = (event: MessageEvent) => {
        try {
          const msg = JSON.parse(event.data as string) as ServerMessage;
          setState((prev) => foldMessage(prev, msg));
        } catch (err) {
          setState((prev) => ({
            ...prev,
            socketError: `unparseable live-feed message: ${String(err)}`,
          }));
        }
      };
      socket.onclose = () => {
        if (disposed) return;
        attempts += 1;
        if (attempts <= 5) {
          setTimeout(connect, Math.min(2000 * attempts, 10_000));
        } else {
          setState((prev) => ({
            ...prev,
            socketError: "live feed disconnected after several retries — reload to reconnect",
          }));
        }
      };
    };
    connect();
    return () => {
      disposed = true;
      socket?.close();
    };
  }, []);
  return state;
}
