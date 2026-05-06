import { Router } from "express";
import db from "../db/index.js";

const router = Router();

router.get("/", (req, res) => {
  const { status, q } = req.query;
  let sql = "SELECT * FROM leads WHERE 1=1";
  const params = [];
  if (status) {
    sql += " AND status = ?";
    params.push(status);
  }
  if (q) {
    sql += " AND (name LIKE ? OR phone LIKE ? OR email LIKE ?)";
    const like = `%${q}%`;
    params.push(like, like, like);
  }
  sql += " ORDER BY created_at DESC";
  res.json(db.prepare(sql).all(...params));
});

router.get("/:id", (req, res) => {
  const lead = db.prepare("SELECT * FROM leads WHERE id = ?").get(req.params.id);
  if (!lead) return res.status(404).json({ error: "not found" });
  res.json(lead);
});

router.post("/", (req, res) => {
  const b = req.body || {};
  if (!b.name) return res.status(400).json({ error: "name required" });
  const result = db
    .prepare(
      `INSERT INTO leads (name, phone, email, address, source, requirement, estimated_value, status, notes, next_follow_up, assigned_to)
       VALUES (@name, @phone, @email, @address, @source, @requirement, @estimated_value, @status, @notes, @next_follow_up, @assigned_to)`
    )
    .run({
      name: b.name,
      phone: b.phone || null,
      email: b.email || null,
      address: b.address || null,
      source: b.source || null,
      requirement: b.requirement || null,
      estimated_value: b.estimated_value || 0,
      status: b.status || "new",
      notes: b.notes || null,
      next_follow_up: b.next_follow_up || null,
      assigned_to: b.assigned_to || null,
    });
  res.json(db.prepare("SELECT * FROM leads WHERE id = ?").get(result.lastInsertRowid));
});

router.put("/:id", (req, res) => {
  const b = req.body || {};
  const existing = db.prepare("SELECT * FROM leads WHERE id = ?").get(req.params.id);
  if (!existing) return res.status(404).json({ error: "not found" });
  const merged = { ...existing, ...b, updated_at: new Date().toISOString() };
  db.prepare(
    `UPDATE leads SET
       name = @name, phone = @phone, email = @email, address = @address,
       source = @source, requirement = @requirement, estimated_value = @estimated_value,
       status = @status, notes = @notes, next_follow_up = @next_follow_up,
       assigned_to = @assigned_to, updated_at = @updated_at
     WHERE id = @id`
  ).run(merged);
  res.json(db.prepare("SELECT * FROM leads WHERE id = ?").get(req.params.id));
});

router.delete("/:id", (req, res) => {
  db.prepare("DELETE FROM leads WHERE id = ?").run(req.params.id);
  res.json({ ok: true });
});

router.post("/:id/convert", (req, res) => {
  const lead = db.prepare("SELECT * FROM leads WHERE id = ?").get(req.params.id);
  if (!lead) return res.status(404).json({ error: "not found" });
  const b = req.body || {};
  const customer = db
    .prepare(
      `INSERT INTO customers (name, type, phone, email, billing_address, notes, lead_id)
       VALUES (@name, @type, @phone, @email, @billing_address, @notes, @lead_id)`
    )
    .run({
      name: b.name || lead.name,
      type: b.type || "residential",
      phone: b.phone || lead.phone,
      email: b.email || lead.email,
      billing_address: b.billing_address || lead.address,
      notes: b.notes || lead.notes,
      lead_id: lead.id,
    });
  db.prepare("UPDATE leads SET status = 'won', updated_at = datetime('now') WHERE id = ?").run(lead.id);
  res.json(db.prepare("SELECT * FROM customers WHERE id = ?").get(customer.lastInsertRowid));
});

export default router;
