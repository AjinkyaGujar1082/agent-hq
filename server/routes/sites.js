import { Router } from "express";
import db from "../db/index.js";

const router = Router();

router.get("/", (req, res) => {
  const { customer_id } = req.query;
  let sql = `SELECT s.*, c.name AS customer_name FROM sites s
             JOIN customers c ON c.id = s.customer_id WHERE 1=1`;
  const params = [];
  if (customer_id) {
    sql += " AND s.customer_id = ?";
    params.push(customer_id);
  }
  sql += " ORDER BY s.created_at DESC";
  res.json(db.prepare(sql).all(...params));
});

router.get("/:id", (req, res) => {
  const site = db
    .prepare(
      `SELECT s.*, c.name AS customer_name, c.phone AS customer_phone, c.email AS customer_email
       FROM sites s JOIN customers c ON c.id = s.customer_id WHERE s.id = ?`
    )
    .get(req.params.id);
  if (!site) return res.status(404).json({ error: "not found" });

  const installations = db
    .prepare("SELECT * FROM installations WHERE site_id = ? ORDER BY installation_date DESC")
    .all(req.params.id);
  for (const inst of installations) {
    inst.items = db
      .prepare(
        `SELECT ii.*, p.name AS product_name, p.sku, p.category
         FROM installation_items ii JOIN products p ON p.id = ii.product_id
         WHERE ii.installation_id = ?`
      )
      .all(inst.id);
  }
  const amc = db.prepare("SELECT * FROM amc_contracts WHERE site_id = ? ORDER BY end_date DESC").all(req.params.id);
  const tickets = db.prepare("SELECT * FROM tickets WHERE site_id = ? ORDER BY reported_at DESC").all(req.params.id);
  res.json({ ...site, installations, amc, tickets });
});

router.post("/", (req, res) => {
  const b = req.body || {};
  if (!b.customer_id || !b.name) return res.status(400).json({ error: "customer_id and name required" });
  const r = db
    .prepare(
      `INSERT INTO sites (customer_id, name, address, contact_person, contact_phone, notes)
       VALUES (@customer_id, @name, @address, @contact_person, @contact_phone, @notes)`
    )
    .run({
      customer_id: b.customer_id,
      name: b.name,
      address: b.address || null,
      contact_person: b.contact_person || null,
      contact_phone: b.contact_phone || null,
      notes: b.notes || null,
    });
  res.json(db.prepare("SELECT * FROM sites WHERE id = ?").get(r.lastInsertRowid));
});

router.put("/:id", (req, res) => {
  const b = req.body || {};
  const existing = db.prepare("SELECT * FROM sites WHERE id = ?").get(req.params.id);
  if (!existing) return res.status(404).json({ error: "not found" });
  const merged = { ...existing, ...b };
  db.prepare(
    `UPDATE sites SET name = @name, address = @address, contact_person = @contact_person,
       contact_phone = @contact_phone, notes = @notes WHERE id = @id`
  ).run(merged);
  res.json(db.prepare("SELECT * FROM sites WHERE id = ?").get(req.params.id));
});

router.delete("/:id", (req, res) => {
  db.prepare("DELETE FROM sites WHERE id = ?").run(req.params.id);
  res.json({ ok: true });
});

export default router;
