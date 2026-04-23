import { Elysia, t } from "elysia";
import { cors } from "@elysiajs/cors";
import { Server as SocketServer } from "socket.io";
import webpush from "web-push";
import { createServer } from "node:http";

const VAPID_PUBLIC =
  "BNnb7j-NPUTtUygN65QfNwUjlthfhrdIy0qy46i-uah73c1EjsLfaITl9D2cGOdMzIDwlR50xhsg2pckNfw1y3U";
const VAPID_PRIVATE = "_vAgOPI7QJAaD_lNXIFLnavFUvu4cxQEjgmjW998ygI";

webpush.setVapidDetails("mailto:admin@notes.local", VAPID_PUBLIC, VAPID_PRIVATE);

type PushSubscription = webpush.PushSubscription;
let subscriptions: PushSubscription[] = [];

interface ReminderEntry {
  timeoutId: ReturnType<typeof setTimeout>;
  text: string;
  reminderTime: number;
}
const reminders = new Map<string, ReminderEntry>();

function sendPushToAll(payload: string) {
  subscriptions.forEach((sub) => {
    webpush.sendNotification(sub, payload).catch((err) => {
      console.error("Push error:", err.statusCode ?? err.message);
      if (err.statusCode === 410) {
        subscriptions = subscriptions.filter((s) => s.endpoint !== sub.endpoint);
      }
    });
  });
}

const elysia = new Elysia()
  .use(cors({ origin: true }))
  .get("/vapid-public", () => ({ key: VAPID_PUBLIC }))
  .post(
    "/subscribe",
    ({ body }) => {
      const sub = body as unknown as PushSubscription;
      const exists = subscriptions.some((s) => s.endpoint === sub.endpoint);
      if (!exists) subscriptions.push(sub);
      return { message: "Подписка сохранена" };
    },
    { body: t.Object({ endpoint: t.String() }, { additionalProperties: true }) }
  )
  .post(
    "/unsubscribe",
    ({ body }) => {
      subscriptions = subscriptions.filter((s) => s.endpoint !== body.endpoint);
      return { message: "Подписка удалена" };
    },
    { body: t.Object({ endpoint: t.String() }) }
  )
  .post("/snooze", ({ query }) => {
    const reminderId = query.reminderId as string;
    if (!reminderId || !reminders.has(reminderId)) {
      return new Response(JSON.stringify({ error: "Reminder not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    const reminder = reminders.get(reminderId)!;
    clearTimeout(reminder.timeoutId);

    const SNOOZE_MS = 5 * 60 * 1000;
    const newTimeoutId = setTimeout(() => {
      sendPushToAll(
        JSON.stringify({
          title: "Напоминание отложено",
          body: reminder.text,
          reminderId,
        })
      );
      reminders.delete(reminderId);
    }, SNOOZE_MS);

    reminders.set(reminderId, {
      timeoutId: newTimeoutId,
      text: reminder.text,
      reminderTime: Date.now() + SNOOZE_MS,
    });

    return { message: "Reminder snoozed for 5 minutes" };
  });

// node:http server so socket.io can attach to it
const httpServer = createServer(async (req, res) => {
  const url = `http://localhost:3001${req.url ?? "/"}`;
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  const body = Buffer.concat(chunks);

  const request = new Request(url, {
    method: req.method ?? "GET",
    headers: req.headers as HeadersInit,
    body: body.length > 0 ? body : undefined,
  });

  const response = await elysia.handle(request);

  const resHeaders: Record<string, string> = {};
  response.headers.forEach((v, k) => (resHeaders[k] = v));
  res.writeHead(response.status, resHeaders);
  const buf = await response.arrayBuffer();
  res.end(Buffer.from(buf));
});

const io = new SocketServer(httpServer, {
  cors: { origin: "*", methods: ["GET", "POST"] },
});

io.on("connection", (socket) => {
  console.log("Клиент подключён:", socket.id);

  socket.on("newTask", (task: { text: string; timestamp: number }) => {
    io.emit("taskAdded", task);
    sendPushToAll(JSON.stringify({ title: "Новая задача", body: task.text }));
  });

  socket.on(
    "newReminder",
    (reminder: { id: string; text: string; reminderTime: number }) => {
      const { id, text, reminderTime } = reminder;
      const delay = reminderTime - Date.now();
      if (delay <= 0) return;

      const timeoutId = setTimeout(() => {
        sendPushToAll(
          JSON.stringify({ title: "!!! Напоминание", body: text, reminderId: id })
        );
        reminders.delete(id);
      }, delay);

      reminders.set(id, { timeoutId, text, reminderTime });
      console.log(`Напоминание запланировано: "${text}" через ${Math.round(delay / 1000)}с`);
    }
  );

  socket.on("disconnect", () => {
    console.log("Клиент отключён:", socket.id);
  });
});

const PORT = 3001;
httpServer.listen(PORT, () => {
  console.log(`🦊 Elysia + Socket.IO запущен на http://localhost:${PORT}`);
});
