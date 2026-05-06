import { Router } from "express";
import db from "../db/index.js";

const router = Router();

function calcWarrantyDate(installDate, months) {
  if (!installDate || !months) return null;
  const d = new Date(installDate);
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

router.get("/", (req, res) => {
  const { site_id, customer_id } = req.query;
  let sql = `SELECT i.*, s.name AS site_name, c.id AS customer_id, c.name AS customer_name
             FROM installations i
             JOIN sites s ON s.id = i.site_id
             JOIN customers c ON c.id = s.customer_id WHERE 1=1`;
  const params = [];
  if (site_id) {
    sql += " AND i.site_id = ?";
    params.push(site_id);
  }
  if (customer_id) {
    sql += " AND c.id = ?";
    params.push(customer_id);
  }
  sql += " ORDER BY i.installation_date DESC";
  res.json(db.prepare(sql).all(...params));
});

router.get("/:id", (req, res) => {
  const inst = db
    .prepare(
      `SELECT i.*, s.name AS site_name, s.address AS site_address, c.name AS customer_name, c.id AS customer_id
       FROM installations i
       JOIN sites s ON s.id = i.site_id
       JOIN customers c ON c.id = s.customer_id
       WHERE i.id = ?`
    )
    .get(req.params.id);
  if (!inst) return res.status(404).json({ error: "not found" });
  inst.items = db
    .prepare(
      `SELECT ii.*, p.name AS product_name, p.sku, p.category, p.warranty_months
       FROM installation_items ii JOIN products p ON p.id = ii.product_id
       WHERE ii.installation_id = ?`
    )
    .all(req.params.id);
  res.json(inst);
});

router.post("/", (req, res) => {
  const b = req.body || {};
  if (!b.site_id || !b.installation_date) {
    return res.status(400).json({ error: "site_id and installation_date required" });
  }
  const items = Array.isArray(b.items) ? b.items : [];

  const tx = db.transaction(() => {
    const total = items.reduce((acc, it) => acc + (it.quantity || 1) * (it.unit_price || 0), 0);
    const r = db
      .prepare(
        `INSERT INTO installations (site_id, installation_date, technician, total_amount, paid_amount, payment_status, notes)
         VALUES (@site_id, @installation_date, @technician, @total_amount, @paid_amount, @payment_status, @notes)`
      )
      .run({
        site_id: b.site_id,
        installation_date: b.installation_date,
        technician: b.technician || null,
        total_amount: b.total_amount ?? total,
        paid_amount: b.paid_amount || 0,
        payment_status: b.payment_status || "pending",
        notes: b.notes || null,
      });
    const installationId = r.lastInsertRowid;

    const insertItem = db.prepare(
      `INSERT INTO installation_items (installation_id, product_id, quantity, unit_price, serial_numbers, warranty_until)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    const decStock = db.prepare("UPDATE products SET stock_qty = stock_qty - ? WHERE id = ?");
    const moveIns = db.prepare(
      `INSERT INTO stock_movements (product_id, change_qty, reason, reference_type, reference_id, notes)
       VALUES (?, ?, 'installation', 'installation', ?, ?)`
    );

    for (const it of items) {
      const product = db.prepare("SELECT * FROM products WHERE id = ?").get(it.product_id);
      if (!product) throw new Error(`product ${it.product_id} not found`);
      const qty = it.quantity || 1;
      const warrantyUntil = it.warranty_until || calcWarrantyDate(b.installation_date, product.warranty_months);
      insertItem.run(
        installationId,
        it.product_id,
        qty,
        it.unit_price ?? product.unit_price,
        it.serial_numbers || null,
        warrantyUntil
      );
      decStock.run(qty, it.product_id);
      moveIns.run(it.product_id, -qty, installationId, `Installation #${installationId}`);
    }
    return installationId;
  });

  const id = tx();
  res.json({ id, ok: true });
});

router.put("/:id", (req, res) => {
  const b = req.body || {};
  const existing = db.prepare("SELECT * FROM installations WHERE id = ?").get(req.params.id);
  if (!existing) return res.status(404).json({ error: "not found" });
  const merged = { ...existing, ...b };
  db.prepare(
    `UPDATE installations SET installation_date = @installation_date, technician = @technician,
       total_amount = @total_amount, paid_amount = @paid_amount, payment_status = @payment_status,
       notes = @notes WHERE id = @id`
  ).run(merged);
  res.json(db.prepare("SELECT * FROM installations WHERE id = ?").get(req.params.id));
});

router.delete("/:id", (req, res) => {
  const items = db.prepare("SELECT * FROM installation_items WHERE installation_id = ?").all(req.params.id);
  const tx = db.transaction(() => {
    for (const it of items) {
      db.prepare("UPDATE products SET stock_qty = stock_qty + ? WHERE id = ?").run(it.quantity, it.product_id);
      db.prepare(
        `INSERT INTO stock_movements (product_id, change_qty, reason, notes) VALUES (?, ?, 'installation_deleted', ?)`
      ).run(it.product_id, it.quantity, `Reverted from installation #${req.params.id}`);
    }
    db.prepare("DELETE FROM installations WHERE id = ?").run(req.params.id);
  });
  tx();
  res.json({ ok: true });
});

export default router;
