import { Router } from "express";
import db from "../db/index.js";

const router = Router();

router.get("/", (req, res) => {
  const { status, site_id, priority } = req.query;
  let sql = `SELECT t.*, s.name AS site_name, c.id AS customer_id, c.name AS customer_name,
                    u.name AS assignee_name
             FROM tickets t
             JOIN sites s ON s.id = t.site_id
             JOIN customers c ON c.id = s.customer_id
             LEFT JOIN users u ON u.id = t.assigned_to WHERE 1=1`;
  const params = [];
  if (status) {
    sql += " AND t.status = ?";
    params.push(status);
  }
  if (site_id) {
    sql += " AND t.site_id = ?";
    params.push(site_id);
  }
  if (priority) {
    sql += " AND t.priority = ?";
    params.push(priority);
  }
  sql += " ORDER BY CASE t.status WHEN 'open' THEN 0 WHEN 'in_progress' THEN 1 ELSE 2 END, t.reported_at DESC";
  res.json(db.prepare(sql).all(...params));
});

router.get("/:id", (req, res) => {
  const ticket = db
    .prepare(
      `SELECT t.*, s.name AS site_name, s.address AS site_address, c.name AS customer_name, c.phone AS customer_phone,
              u.name AS assignee_name
       FROM tickets t JOIN sites s ON s.id = t.site_id
       JOIN customers c ON c.id = s.customer_id
       LEFT JOIN users u ON u.id = t.assigned_to
       WHERE t.id = ?`
    )
    .get(req.params.id);
  if (!ticket) return res.status(404).json({ error: "not found" });
  res.json(ticket);
});

router.post("/", (req, res) => {
  const b = req.body || {};
  if (!b.site_id || !b.title) return res.status(400).json({ error: "site_id and title required" });
  const r = db
    .prepare(
      `INSERT INTO tickets (site_id, title, description, priority, status, assigned_to, charge_amount)
       VALUES (@site_id, @title, @description, @priority, @status, @assigned_to, @charge_amount)`
    )
    .run({
      site_id: b.site_id,
      title: b.title,
      description: b.description || null,
      priority: b.priority || "normal",
      status: b.status || "open",
      assigned_to: b.assigned_to || null,
      charge_amount: b.charge_amount || 0,
    });
  res.json(db.prepare("SELECT * FROM tickets WHERE id = ?").get(r.lastInsertRowid));
});

router.put("/:id", (req, res) => {
  const b = req.body || {};
  const existing = db.prepare("SELECT * FROM tickets WHERE id = ?").get(req.params.id);
  if (!existing) return res.status(404).json({ error: "not found" });
  const merged = { ...existing, ...b };
  if (merged.status === "resolved" && !merged.resolved_at) {
    merged.resolved_at = new Date().toISOString();
  }
  if (merged.status !== "resolved") merged.resolved_at = null;
  db.prepare(
    `UPDATE tickets SET title = @title, description = @description, priority = @priority,
       status = @status, assigned_to = @assigned_to, resolved_at = @resolved_at,
       resolution = @resolution, charge_amount = @charge_amount WHERE id = @id`
  ).run(merged);
  res.json(db.prepare("SELECT * FROM tickets WHERE id = ?").get(req.params.id));
});

router.delete("/:id", (req, res) => {
  db.prepare("DELETE FROM tickets WHERE id = ?").run(req.params.id);
  res.json({ ok: true });
});

export default router;
