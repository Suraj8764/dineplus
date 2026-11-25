import { createServer } from "http";
import next from "next";
import { Server as SocketIOServer } from "socket.io";
import {
  kitchenRoom,
  restaurantRoom,
  staffRoom,
  tableRoom,
  waiterRoom,
} from "./src/lib/realtime";

const dev = process.env.NODE_ENV !== "production";
const hostname = "0.0.0.0";
const port = parseInt(process.env.PORT || "3000", 10);

const app = next({ dev, hostname, port });
const handler = app.getRequestHandler();

app.prepare().then(() => {
  const httpServer = createServer((req, res) => {
    handler(req, res);
  });

  const io = new SocketIOServer(httpServer, {
    path: "/socket.io",
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  globalThis.__velouteIO = io;

  io.on("connection", (socket) => {
    socket.on(
      "join:restaurant",
      (payload: { restaurantId?: string }) => {
        if (payload?.restaurantId) {
          socket.join(restaurantRoom(payload.restaurantId));
        }
      }
    );

    socket.on("join:staff", (payload: { restaurantId?: string }) => {
      if (payload?.restaurantId) {
        socket.join(restaurantRoom(payload.restaurantId));
        socket.join(staffRoom(payload.restaurantId));
        socket.join(waiterRoom(payload.restaurantId));
      }
    });

    socket.on("join:kitchen", (payload: { restaurantId?: string }) => {
      if (payload?.restaurantId) {
        socket.join(restaurantRoom(payload.restaurantId));
        socket.join(kitchenRoom(payload.restaurantId));
      }
    });

    socket.on("join:waiter", (payload: { restaurantId?: string }) => {
      if (payload?.restaurantId) {
        socket.join(restaurantRoom(payload.restaurantId));
        socket.join(waiterRoom(payload.restaurantId));
      }
    });

    socket.on(
      "join:table",
      (payload: { restaurantId?: string; tableId?: string }) => {
        if (payload?.restaurantId) {
          socket.join(restaurantRoom(payload.restaurantId));
          if (payload.tableId) {
            socket.join(tableRoom(payload.restaurantId, payload.tableId));
          }
        }
      }
    );
  });

  httpServer
    .once("error", (err) => {
      console.error(err);
      process.exit(1);
    })
    .listen(port, () => {
      console.log(`> Veloute Dining Systems ready on http://localhost:${port}`);
    });
});
