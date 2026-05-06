import { Router } from "express";
import db from "../db/index.js";

const router = Router();

router.get("/", (_req, res) => {
  const counts = {
    leads_open: db.prepare("SELECT COUNT(*) AS c FROM leads WHERE status NOT IN ('won','lost')").get().c,
    customers: db.prepare("SELECT COUNT(*) AS c FROM customers").get().c,
    sites: db.prepare("SELECT COUNT(*) AS c FROM sites").get().c,
    open_tickets: db.prepare("SELECT COUNT(*) AS c FROM tickets WHERE status != 'resolved'").get().c,
    active_amc: db.prepare("SELECT COUNT(*) AS c FROM amc_contracts WHERE status = 'active'").get().c,
    low_stock: db.prepare("SELECT COUNT(*) AS c FROM products WHERE stock_qty <= reorder_level").get().c,
  };

  const expiring_amc = db
    .prepare(
      `SELECT a.*, s.name AS site_name, c.name AS customer_name, c.id AS customer_id
       FROM amc_contracts a JOIN sites s ON s.id = a.site_id
       JOIN customers c ON c.id = s.customer_id
       WHERE a.status = 'active' AND date(a.end_date) <= date('now', '+30 days')
       ORDER BY date(a.end_date) ASC LIMIT 10`
    )
    .all();

  const recent_tickets = db
    .prepare(
      `SELECT t.*, s.name AS site_name, c.name AS customer_name
       FROM tickets t JOIN sites s ON s.id = t.site_id
       JOIN customers c ON c.id = s.customer_id
       WHERE t.status != 'resolved'
       ORDER BY t.reported_at DESC LIMIT 10`
    )
    .all();

  const upcoming_followups = db
    .prepare(
      `SELECT * FROM leads
       WHERE next_follow_up IS NOT NULL AND date(next_follow_up) <= date('now', '+7 days')
         AND status NOT IN ('won','lost')
       ORDER BY date(next_follow_up) ASC LIMIT 10`
    )
    .all();

  const low_stock = db
    .prepare("SELECT * FROM products WHERE stock_qty <= reorder_level ORDER BY stock_qty ASC LIMIT 10")
    .all();

  const revenue_this_month = db
    .prepare(
      `SELECT COALESCE(SUM(paid_amount), 0) AS total FROM installations
       WHERE strftime('%Y-%m', installation_date) = strftime('%Y-%m', 'now')`
    )
    .get().total;

  const revenue_last_30d = db
    .prepare(
      `SELECT COALESCE(SUM(paid_amount), 0) AS total FROM installations
       WHERE date(installation_date) >= date('now', '-30 days')`
    )
    .get().total;

  res.json({
    counts,
    expiring_amc,
    recent_tickets,
    upcoming_followups,
    low_stock,
    revenue_this_month,
    revenue_last_30d,
  });
});

export default router;
