import { Router } from "express";
import db from "../db/index.js";

const router = Router();

router.get("/", (req, res) => {
  const { status, expiring } = req.query;
  let sql = `SELECT a.*, s.name AS site_name, c.id AS customer_id, c.name AS customer_name
             FROM amc_contracts a
             JOIN sites s ON s.id = a.site_id
             JOIN customers c ON c.id = s.customer_id WHERE 1=1`;
  const params = [];
  if (status) {
    sql += " AND a.status = ?";
    params.push(status);
  }
  if (expiring) {
    const days = Number(expiring) || 30;
    sql += ` AND date(a.end_date) <= date('now', '+${days} days') AND date(a.end_date) >= date('now')`;
  }
  sql += " ORDER BY date(a.end_date) ASC";
  res.json(db.prepare(sql).all(...params));
});

router.get("/:id", (req, res) => {
  const amc = db
    .prepare(
      `SELECT a.*, s.name AS site_name, c.name AS customer_name, c.id AS customer_id
       FROM amc_contracts a JOIN sites s ON s.id = a.site_id
       JOIN customers c ON c.id = s.customer_id WHERE a.id = ?`
    )
    .get(req.params.id);
  if (!amc) return res.status(404).json({ error: "not found" });
  res.json(amc);
});

router.post("/", (req, res) => {
  const b = req.body || {};
  if (!b.site_id || !b.start_date || !b.end_date) {
    return res.status(400).json({ error: "site_id, start_date, end_date required" });
  }
  const r = db
    .prepare(
      `INSERT INTO amc_contracts (site_id, start_date, end_date, amount, visits_per_year, status, notes)
       VALUES (@site_id, @start_date, @end_date, @amount, @visits_per_year, @status, @notes)`
    )
    .run({
      site_id: b.site_id,
      start_date: b.start_date,
      end_date: b.end_date,
      amount: b.amount || 0,
      visits_per_year: b.visits_per_year || 4,
      status: b.status || "active",
      notes: b.notes || null,
    });
  res.json(db.prepare("SELECT * FROM amc_contracts WHERE id = ?").get(r.lastInsertRowid));
});

router.put("/:id", (req, res) => {
  const b = req.body || {};
  const existing = db.prepare("SELECT * FROM amc_contracts WHERE id = ?").get(req.params.id);
  if (!existing) return res.status(404).json({ error: "not found" });
  const merged = { ...existing, ...b };
  db.prepare(
    `UPDATE amc_contracts SET start_date = @start_date, end_date = @end_date, amount = @amount,
       visits_per_year = @visits_per_year, status = @status, notes = @notes WHERE id = @id`
  ).run(merged);
  res.json(db.prepare("SELECT * FROM amc_contracts WHERE id = ?").get(req.params.id));
});

router.delete("/:id", (req, res) => {
  db.prepare("DELETE FROM amc_contracts WHERE id = ?").run(req.params.id);
  res.json({ ok: true });
});

router.post("/:id/renew", (req, res) => {
  const amc = db.prepare("SELECT * FROM amc_contracts WHERE id = ?").get(req.params.id);
  if (!amc) return res.status(404).json({ error: "not found" });
  const { months = 12, amount, notes } = req.body || {};
  const newStart = amc.end_date;
  const d = new Date(newStart);
  d.setMonth(d.getMonth() + months);
  const newEnd = d.toISOString().slice(0, 10);
  const tx = db.transaction(() => {
    db.prepare("UPDATE amc_contracts SET status = 'renewed' WHERE id = ?").run(req.params.id);
    db.prepare(
      `INSERT INTO amc_contracts (site_id, start_date, end_date, amount, visits_per_year, status, notes)
       VALUES (?, ?, ?, ?, ?, 'active', ?)`
    ).run(amc.site_id, newStart, newEnd, amount ?? amc.amount, amc.visits_per_year, notes || null);
  });
  tx();
  res.json({ ok: true });
});

export default router;
