import { Router } from "express";
import db from "../db/index.js";

const router = Router();

router.get("/", (req, res) => {
  const { q, category, low } = req.query;
  let sql = "SELECT * FROM products WHERE 1=1";
  const params = [];
  if (q) {
    sql += " AND (name LIKE ? OR sku LIKE ? OR brand LIKE ? OR model LIKE ?)";
    const like = `%${q}%`;
    params.push(like, like, like, like);
  }
  if (category) {
    sql += " AND category = ?";
    params.push(category);
  }
  if (low === "true") {
    sql += " AND stock_qty <= reorder_level";
  }
  sql += " ORDER BY category, name";
  res.json(db.prepare(sql).all(...params));
});

router.get("/categories", (_req, res) => {
  const rows = db.prepare("SELECT DISTINCT category FROM products ORDER BY category").all();
  res.json(rows.map((r) => r.category));
});

router.get("/:id", (req, res) => {
  const product = db.prepare("SELECT * FROM products WHERE id = ?").get(req.params.id);
  if (!product) return res.status(404).json({ error: "not found" });
  const movements = db
    .prepare("SELECT * FROM stock_movements WHERE product_id = ? ORDER BY created_at DESC LIMIT 50")
    .all(req.params.id);
  res.json({ ...product, movements });
});

router.post("/", (req, res) => {
  const b = req.body || {};
  if (!b.name || !b.category) return res.status(400).json({ error: "name and category required" });
  const r = db
    .prepare(
      `INSERT INTO products (sku, name, category, brand, model, description, unit_cost, unit_price, stock_qty, reorder_level, warranty_months)
       VALUES (@sku, @name, @category, @brand, @model, @description, @unit_cost, @unit_price, @stock_qty, @reorder_level, @warranty_months)`
    )
    .run({
      sku: b.sku || null,
      name: b.name,
      category: b.category,
      brand: b.brand || null,
      model: b.model || null,
      description: b.description || null,
      unit_cost: b.unit_cost || 0,
      unit_price: b.unit_price || 0,
      stock_qty: b.stock_qty || 0,
      reorder_level: b.reorder_level || 0,
      warranty_months: b.warranty_months || 12,
    });
  res.json(db.prepare("SELECT * FROM products WHERE id = ?").get(r.lastInsertRowid));
});

router.put("/:id", (req, res) => {
  const b = req.body || {};
  const existing = db.prepare("SELECT * FROM products WHERE id = ?").get(req.params.id);
  if (!existing) return res.status(404).json({ error: "not found" });
  const merged = { ...existing, ...b };
  db.prepare(
    `UPDATE products SET sku = @sku, name = @name, category = @category, brand = @brand,
       model = @model, description = @description, unit_cost = @unit_cost, unit_price = @unit_price,
       stock_qty = @stock_qty, reorder_level = @reorder_level, warranty_months = @warranty_months
     WHERE id = @id`
  ).run(merged);
  res.json(db.prepare("SELECT * FROM products WHERE id = ?").get(req.params.id));
});

router.delete("/:id", (req, res) => {
  db.prepare("DELETE FROM products WHERE id = ?").run(req.params.id);
  res.json({ ok: true });
});

router.post("/:id/stock", (req, res) => {
  const { change_qty, reason, notes } = req.body || {};
  if (typeof change_qty !== "number") return res.status(400).json({ error: "change_qty (number) required" });
  const product = db.prepare("SELECT * FROM products WHERE id = ?").get(req.params.id);
  if (!product) return res.status(404).json({ error: "not found" });
  const tx = db.transaction(() => {
    db.prepare("UPDATE products SET stock_qty = stock_qty + ? WHERE id = ?").run(change_qty, req.params.id);
    db.prepare(
      "INSERT INTO stock_movements (product_id, change_qty, reason, notes) VALUES (?, ?, ?, ?)"
    ).run(req.params.id, change_qty, reason || "manual", notes || null);
  });
  tx();
  res.json(db.prepare("SELECT * FROM products WHERE id = ?").get(req.params.id));
});

export default router;
