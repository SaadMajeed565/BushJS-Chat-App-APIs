import type { WebSocket } from 'bushjs';

const rooms = new Map<string, Set<WebSocket>>();

function ensureRoom(chatId: string): Set<WebSocket> {
  let set = rooms.get(chatId);
  if (!set) {
    set = new Set();
    rooms.set(chatId, set);
  }
  return set;
}

export function joinChatRoom(chatId: string, ws: WebSocket): void {
  ensureRoom(chatId).add(ws);
}

export function leaveChatRoom(chatId: string, ws: WebSocket): void {
  const set = rooms.get(chatId);
  if (!set) {
    return;
  }
  set.delete(ws);
  if (set.size === 0) {
    rooms.delete(chatId);
  }
}

export function leaveAllChatRooms(ws: WebSocket): void {
  for (const [chatId, set] of rooms) {
    if (set.has(ws)) {
      set.delete(ws);
      if (set.size === 0) {
        rooms.delete(chatId);
      }
    }
  }
}

export function broadcastToChat(chatId: string, data: string, exclude?: WebSocket): void {
  const set = rooms.get(chatId);
  if (!set) {
    return;
  }
  for (const client of set) {
    if (exclude && client === exclude) {
      continue;
    }
    if (client.readyState === 1) {
      client.send(data);
    }
  }
}

export function broadcastChatMessage(
  chatId: string,
  payload: { id: string; chatId: string; userId: string; body: string; createdAt?: unknown }
): void {
  const data = JSON.stringify({ type: 'message', payload });
  broadcastToChat(chatId, data);
}
