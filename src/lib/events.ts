import { EventEmitter } from "node:events";

export type LiveEvent =
  | { type: "bonus:created"; memberId: number; bonusId: number }
  | { type: "bonus:deleted"; memberId: number; bonusId: number }
  | { type: "member:created"; memberId: number };

const globalForEvents = globalThis as unknown as { bonusEvents?: EventEmitter };

// One emitter per server process, shared by every route (and kept across hot reloads).
export const liveEvents = globalForEvents.bonusEvents ?? new EventEmitter();
liveEvents.setMaxListeners(0);
globalForEvents.bonusEvents = liveEvents;

export function publish(event: LiveEvent) {
  liveEvents.emit("event", event);
}
