import "dotenv/config";
import { createServer } from "node:http";
import { Server } from "socket.io";
import { getServerEnv } from "../lib/env";
import {
  verifyRealtimeToken,
  type RealtimeTokenPayload,
} from "../lib/realtime-token";
import {
  cursorMoveInputSchema,
  elementCreateEventSchema,
  elementDeleteEventSchema,
  elementUpdateEventSchema,
  pickCursorColor,
  strokeLiveEndEventSchema,
  strokeLiveEventSchema,
  syncBatchEventSchema,
  taskCreateEventSchema,
  taskDeleteEventSchema,
  taskUpdateEventSchema,
  workspaceTitleEventSchema,
  type PresenceUser,
} from "../modules/realtime/realtime.schema";

interface AuthedSocketData {
  claims: RealtimeTokenPayload;
  room: string;
  color: string;
}

const env = getServerEnv();
const PORT = Number.parseInt(env.REALTIME_PORT ?? "3001", 10) || 3001;
const CORS_ORIGIN = env.REALTIME_CORS_ORIGIN
  ? env.REALTIME_CORS_ORIGIN.split(",").map((s) => s.trim())
  : true;

const httpServer = createServer((req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, service: "spacekarsa-realtime" }));
    return;
  }
  res.writeHead(404);
  res.end();
});

const io = new Server(httpServer, {
  cors: {
    origin: CORS_ORIGIN,
    credentials: true,
  },
  transports: ["websocket", "polling"],
  maxHttpBufferSize: 1_000_000,
});

// roomName -> Map<socketId, PresenceUser>
const roomSockets = new Map<string, Map<string, PresenceUser>>();

function getUniquePresenceList(room: string): PresenceUser[] {
  const map = roomSockets.get(room);
  if (!map) return [];
  const byUser = new Map<string, PresenceUser>();
  for (const user of map.values()) {
    byUser.set(user.userId, user);
  }
  return Array.from(byUser.values());
}

function broadcastPresence(room: string) {
  io.to(room).emit("presence:sync", {
    users: getUniquePresenceList(room),
  });
}

io.use((socket, next) => {
  const rawToken =
    typeof socket.handshake.auth?.token === "string"
      ? socket.handshake.auth.token
      : "";
  const claims = verifyRealtimeToken(rawToken);
  if (!claims) {
    next(new Error("UNAUTHORIZED_REALTIME_TOKEN"));
    return;
  }

  const data: AuthedSocketData = {
    claims,
    room: `workspace:${claims.workspaceId}`,
    color: pickCursorColor(claims.userId),
  };
  socket.data = data;
  next();
});

io.on("connection", (socket) => {
  const { claims, room, color } = socket.data as AuthedSocketData;
  void socket.join(room);

  let members = roomSockets.get(room);
  if (!members) {
    members = new Map();
    roomSockets.set(room, members);
  }
  members.set(socket.id, {
    userId: claims.userId,
    name: claims.name,
    avatarUrl: claims.avatarUrl,
    color,
  });

  broadcastPresence(room);

  socket.on("cursor:move", (raw: unknown) => {
    const parsed = cursorMoveInputSchema.safeParse(raw);
    if (!parsed.success) return;
    socket.to(room).emit("cursor:move", {
      socketId: socket.id,
      userId: claims.userId,
      name: claims.name,
      avatarUrl: claims.avatarUrl,
      color,
      x: parsed.data.x,
      y: parsed.data.y,
    });
  });

  socket.on("cursor:leave", () => {
    socket.to(room).emit("cursor:leave", { socketId: socket.id });
  });

  socket.on("element:create", (raw: unknown) => {
    if (!claims.canEdit) return;
    const parsed = elementCreateEventSchema.safeParse(raw);
    if (!parsed.success) return;
    if (parsed.data.element.workspaceId !== claims.workspaceId) return;
    socket.to(room).emit("element:create", parsed.data);
  });

  socket.on("element:update", (raw: unknown) => {
    if (!claims.canEdit) return;
    const parsed = elementUpdateEventSchema.safeParse(raw);
    if (!parsed.success) return;
    socket.to(room).emit("element:update", parsed.data);
  });

  socket.on("element:delete", (raw: unknown) => {
    if (!claims.canEdit) return;
    const parsed = elementDeleteEventSchema.safeParse(raw);
    if (!parsed.success) return;
    socket.to(room).emit("element:delete", parsed.data);
  });

  socket.on("task:create", (raw: unknown) => {
    if (!claims.canEdit) return;
    const parsed = taskCreateEventSchema.safeParse(raw);
    if (!parsed.success) return;
    if (parsed.data.taskCard.workspaceId !== claims.workspaceId) return;
    socket.to(room).emit("task:create", parsed.data);
  });

  socket.on("task:update", (raw: unknown) => {
    if (!claims.canEdit) return;
    const parsed = taskUpdateEventSchema.safeParse(raw);
    if (!parsed.success) return;
    socket.to(room).emit("task:update", parsed.data);
  });

  socket.on("task:delete", (raw: unknown) => {
    if (!claims.canEdit) return;
    const parsed = taskDeleteEventSchema.safeParse(raw);
    if (!parsed.success) return;
    socket.to(room).emit("task:delete", parsed.data);
  });

  socket.on("workspace:title", (raw: unknown) => {
    if (!claims.canEdit) return;
    const parsed = workspaceTitleEventSchema.safeParse(raw);
    if (!parsed.success) return;
    socket.to(room).emit("workspace:title", parsed.data);
  });

  socket.on("sync:batch", (raw: unknown) => {
    if (!claims.canEdit) return;
    const parsed = syncBatchEventSchema.safeParse(raw);
    if (!parsed.success) return;
    const validElements = parsed.data.elements.filter(
      (el) => el.workspaceId === claims.workspaceId,
    );
    const validTasks = parsed.data.taskCards.filter(
      (card) => card.workspaceId === claims.workspaceId,
    );
    if (validElements.length === 0 && validTasks.length === 0) return;
    socket.to(room).emit("sync:batch", {
      elements: validElements,
      taskCards: validTasks,
    });
  });

  socket.on("stroke:live", (raw: unknown) => {
    if (!claims.canEdit) return;
    const parsed = strokeLiveEventSchema.safeParse(raw);
    if (!parsed.success) return;
    socket.to(room).emit("stroke:live", {
      socketId: socket.id,
      ...parsed.data,
    });
  });

  socket.on("stroke:live:end", (raw: unknown) => {
    if (!claims.canEdit) return;
    const parsed = strokeLiveEndEventSchema.safeParse(raw);
    if (!parsed.success) return;
    socket.to(room).emit("stroke:live:end", {
      socketId: socket.id,
      strokeId: parsed.data.strokeId,
    });
  });

  socket.on("disconnect", () => {
    const roomMap = roomSockets.get(room);
    if (roomMap) {
      roomMap.delete(socket.id);
      if (roomMap.size === 0) {
        roomSockets.delete(room);
      }
    }
    socket.to(room).emit("cursor:leave", { socketId: socket.id });
    broadcastPresence(room);
  });
});

httpServer.listen(PORT, () => {
  process.stdout.write(
    `[spacekarsa-realtime] Socket.io listening on http://localhost:${PORT}\n`,
  );
});

