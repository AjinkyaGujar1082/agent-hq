import { Router } from "express";
import db from "../db/index.js";

const router = Router();

router.get("/", (req, res) => {
  const { q } = req.query;
  let sql = `SELECT c.*, (SELECT COUNT(*) FROM sites s WHERE s.customer_id = c.id) AS site_count
             FROM customers c WHERE 1=1`;
  const params = [];
  if (q) {
    sql += " AND (c.name LIKE ? OR c.phone LIKE ? OR c.email LIKE ?)";
    const like = `%${q}%`;
    params.push(like, like, like);
  }
  sql += " ORDER BY c.created_at DESC";
  res.json(db.prepare(sql).all(...params));
});

router.get("/:id", (req, res) => {
  const customer = db.prepare("SELECT * FROM customers WHERE id = ?").get(req.params.id);
  if (!customer) return res.status(404).json({ error: "not found" });
  const sites = db.prepare("SELECT * FROM sites WHERE customer_id = ? ORDER BY created_at DESC").all(req.params.id);
  res.json({ ...customer, sites });
});

router.post("/", (req, res) => {
  const b = req.body || {};
  if (!b.name) return res.status(400).json({ error: "name required" });
  const r = db
    .prepare(
      `INSERT INTO customers (name, type, phone, alt_phone, email, gst_number, billing_address, notes)
       VALUES (@name, @type, @phone, @alt_phone, @email, @gst_number, @billing_address, @notes)`
    )
    .run({
      name: b.name,
      type: b.type || "residential",
      phone: b.phone || null,
      alt_phone: b.alt_phone || null,
      email: b.email || null,
      gst_number: b.gst_number || null,
      billing_address: b.billing_address || null,
      notes: b.notes || null,
    });
  res.json(db.prepare("SELECT * FROM customers WHERE id = ?").get(r.lastInsertRowid));
});

router.put("/:id", (req, res) => {
  const b = req.body || {};
  const existing = db.prepare("SELECT * FROM customers WHERE id = ?").get(req.params.id);
  if (!existing) return res.status(404).json({ error: "not found" });
  const merged = { ...existing, ...b, updated_at: new Date().toISOString() };
  db.prepare(
    `UPDATE customers SET
       name = @name, type = @type, phone = @phone, alt_phone = @alt_phone,
       email = @email, gst_number = @gst_number, billing_address = @billing_address,
       notes = @notes, updated_at = @updated_at
     WHERE id = @id`
  ).run(merged);
  res.json(db.prepare("SELECT * FROM customers WHERE id = ?").get(req.params.id));
});

router.delete("/:id", (req, res) => {
  db.prepare("DELETE FROM customers WHERE id = ?").run(req.params.id);
  res.json({ ok: true });
});

export default router;
