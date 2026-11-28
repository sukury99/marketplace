import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import { createServer as createVite } from "vite";
import react from "@vitejs/plugin-react";
import { ensureSession } from "./db.js";
import { data, publicState, store, withSession } from "./engine.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const app = express();
app.use(express.json({ limit: "2mb" }));

function route(method, url, fn) {
  app[method](url, (req, res, next) => {
    Promise.resolve(fn(req, res)).catch(next);
  });
}
app.use("/img", express.static(path.join(root, "marketplace/img")));
app.use("/fonts", express.static(path.join(root, "marketplace/fonts")));
app.use("/css", express.static(path.join(root, "marketplace/css")));
app.use("/diagrams", express.static(path.join(root, "diagrams")));

function sessionId(req, res) {
  const raw = req.headers.cookie || "";
  const hit = raw.split(";").map((part) => part.trim()).find((part) => part.startsWith("puply="));
  let id = hit ? decodeURIComponent(hit.slice("puply=".length)) : "";
  if (!id) {
    id = crypto.randomUUID();
    res.setHeader("Set-Cookie", `puply=${id}; Path=/; HttpOnly; SameSite=Lax`);
  }
  ensureSession(id);
  return id;
}

route("get", "/api/bootstrap", async (req, res) => {
  const id = sessionId(req, res);
  const body = await withSession(id, () => publicState());
  res.json(body);
});

route("post", "/api/login", async (req, res) => {
  const id = sessionId(req, res);
  const result = await withSession(id, () => store.login(req.body.email || "", req.body.password || ""));
  const state = await withSession(id, () => publicState());
  res.json({ ...result, user: result.ok ? state.user : null, state });
});

route("post", "/api/logout", async (req, res) => {
  const id = sessionId(req, res);
  await withSession(id, () => store.logout());
  res.json(await withSession(id, () => publicState()));
});

route("post", "/api/register", async (req, res) => {
  const id = sessionId(req, res);
  const result = await withSession(id, () => store.register(req.body || {}));
  res.json({ ...result, state: await withSession(id, () => publicState()) });
});

route("post", "/api/city", async (req, res) => {
  const id = sessionId(req, res);
  await withSession(id, () => store.setCity(req.body.city));
  res.json(await withSession(id, () => publicState()));
});

route("post", "/api/cart", async (req, res) => {
  const id = sessionId(req, res);
  const result = await withSession(id, () => {
    if (req.body.mode === "set") {
      store.setQty(req.body.productId, Number(req.body.qty));
      return { ok: true };
    }
    return store.addToCart(req.body.productId, Number(req.body.qty) || 1);
  });
  res.json({ ...result, state: await withSession(id, () => publicState()) });
});

route("post", "/api/wish", async (req, res) => {
  const id = sessionId(req, res);
  await withSession(id, () => store.toggleWish(req.body.productId));
  res.json(await withSession(id, () => publicState()));
});

route("post", "/api/checkout", async (req, res) => {
  const id = sessionId(req, res);
  const result = await withSession(id, () => store.checkout(req.body || {}));
  res.json({ ...result, state: await withSession(id, () => publicState()) });
});

route("post", "/api/ship", async (req, res) => {
  const id = sessionId(req, res);
  await withSession(id, () => store.ship(req.body.orderId));
  res.json(await withSession(id, () => publicState()));
});

route("post", "/api/confirm", async (req, res) => {
  const id = sessionId(req, res);
  const result = await withSession(id, () => store.confirm(req.body.orderId));
  res.json({ ...result, state: await withSession(id, () => publicState()) });
});

route("post", "/api/refuse", async (req, res) => {
  const id = sessionId(req, res);
  const result = await withSession(id, () => store.refuse(req.body.orderId));
  res.json({ ...result, state: await withSession(id, () => publicState()) });
});

route("post", "/api/review", async (req, res) => {
  const id = sessionId(req, res);
  const result = await withSession(id, () => store.addReview(req.body.productId, req.body.rating, req.body.text || ""));
  res.json({ ...result, state: await withSession(id, () => publicState()) });
});

route("post", "/api/product", async (req, res) => {
  const id = sessionId(req, res);
  const result = await withSession(id, () => store.saveProduct(req.body || {}));
  res.json({ ...result, state: await withSession(id, () => publicState()) });
});

route("post", "/api/moderate", async (req, res) => {
  const id = sessionId(req, res);
  await withSession(id, () => store.moderate(req.body.productId, Boolean(req.body.approve)));
  res.json(await withSession(id, () => publicState()));
});

route("post", "/api/ticket", async (req, res) => {
  const id = sessionId(req, res);
  const result = await withSession(id, () => store.addTicket(req.body.topic, req.body.text || ""));
  res.json({ ...result, state: await withSession(id, () => publicState()) });
});

route("post", "/api/ticket/close", async (req, res) => {
  const id = sessionId(req, res);
  await withSession(id, () => store.closeTicket(req.body.id));
  res.json(await withSession(id, () => publicState()));
});

route("post", "/api/payout", async (req, res) => {
  const id = sessionId(req, res);
  const result = await withSession(id, () => store.requestPayout());
  res.json({ ...result, state: await withSession(id, () => publicState()) });
});

route("post", "/api/metrics", async (req, res) => {
  const id = sessionId(req, res);
  const metrics = await withSession(id, () => store.metrics(req.body || {}));
  res.json(metrics);
});

route("get", "/api/samples", async (req, res) => {
  const id = sessionId(req, res);
  const sample = await withSession(id, () => data.sampleFeeds());
  res.json(sample);
});

route("post", "/api/reconcile", async (req, res) => {
  const id = sessionId(req, res);
  const report = await withSession(id, () => {
    if (req.body.feeds && req.body.feeds.ads) store.absorbAds(req.body.feeds.ads);
    return store.reconcile(req.body.feeds, req.body.filters || {});
  });
  res.json(report);
});

route("post", "/api/reset", async (req, res) => {
  const id = sessionId(req, res);
  await withSession(id, () => store.reset());
  res.json(await withSession(id, () => publicState()));
});

const vite = await createVite({
  root: path.join(root, "client"),
  configFile: false,
  plugins: [react()],
  server: { middlewareMode: true },
  appType: "custom",
});
app.use(vite.middlewares);

const template = fs.readFileSync(path.join(root, "client/index.html"), "utf8");
app.use(async (req, res, next) => {
  if (req.method !== "GET" || req.path.startsWith("/api")) return next();
  try {
    const html = await vite.transformIndexHtml(req.originalUrl, template);
    res.status(200).set({ "Content-Type": "text/html" }).end(html);
  } catch (error) {
    vite.ssrFixStacktrace(error);
    next(error);
  }
});

const port = 8787;
app.listen(port, () => {
  console.log(`Puply http://127.0.0.1:${port}`);
});
