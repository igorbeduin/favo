import type { WebSocket } from "ws";

export interface RealtimeEvent {
  type: "message.created" | "message.pinned" | "message.unpinned";
  groupId: string;
  meetupId: string | null;
  payload: Record<string, unknown>;
  timestamp: string;
}

type EventListener = (event: RealtimeEvent) => void;

export class RealtimeHub {
  private readonly rooms = new Map<string, Set<WebSocket>>();
  private readonly listeners = new Set<EventListener>();

  private channelKey(groupId: string, meetupId: string | null): string {
    return meetupId ? `group:${groupId}:meetup:${meetupId}` : `group:${groupId}`;
  }

  subscribeSocket(groupId: string, meetupId: string | null, socket: WebSocket): () => void {
    const key = this.channelKey(groupId, meetupId);
    let room = this.rooms.get(key);
    if (!room) {
      room = new Set();
      this.rooms.set(key, room);
    }
    room.add(socket);

    return () => {
      const current = this.rooms.get(key);
      if (!current) return;
      current.delete(socket);
      if (current.size === 0) {
        this.rooms.delete(key);
      }
    };
  }

  onEvent(listener: EventListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  publish(event: Omit<RealtimeEvent, "timestamp">): void {
    const fullEvent: RealtimeEvent = {
      ...event,
      timestamp: new Date().toISOString(),
    };

    for (const listener of this.listeners) {
      listener(fullEvent);
    }

    const key = this.channelKey(event.groupId, event.meetupId);
    const room = this.rooms.get(key);
    if (!room || room.size === 0) {
      return;
    }

    const serialized = JSON.stringify(fullEvent);
    for (const socket of room) {
      if (socket.readyState === socket.OPEN) {
        socket.send(serialized);
      }
    }
  }
}
