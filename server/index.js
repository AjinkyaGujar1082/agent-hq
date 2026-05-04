import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

import { requireAuth } from "./auth.js";
import authRoutes from "./routes/auth.js";
import leadsRoutes from "./routes/leads.js";
import customersRoutes from "./routes/customers.js";
import sitesRoutes from "./routes/sites.js";
import productsRoutes from "./routes/products.js";
import installationsRoutes from "./routes/installations.js";
import amcRoutes from "./routes/amc.js";
import ticketsRoutes from "./routes/tickets.js";
import dashboardRoutes from "./routes/dashboard.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.use(cors());
app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.use("/api/auth", authRoutes);
app.use("/api/leads", requireAuth, leadsRoutes);
app.use("/api/customers", requireAuth, customersRoutes);
app.use("/api/sites", requireAuth, sitesRoutes);
app.use("/api/products", requireAuth, productsRoutes);
app.use("/api/installations", requireAuth, installationsRoutes);
app.use("/api/amc", requireAuth, amcRoutes);
app.use("/api/tickets", requireAuth, ticketsRoutes);
app.use("/api/dashboard", requireAuth, dashboardRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: err.message || "server error" });
});

const distPath = path.join(__dirname, "..", "dist");
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get("*", (_req, res) => res.sendFile(path.join(distPath, "index.html")));
}

const PORT = Number(process.env.PORT || 4000);
app.listen(PORT, () => console.log(`SecureCRM server listening on http://localhost:${PORT}`));
