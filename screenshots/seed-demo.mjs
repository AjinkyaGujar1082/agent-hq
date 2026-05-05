// Populates rich demo data via the REST API so the screenshots look realistic.
// Boots the server itself if not already running on :4000.
// Idempotent: only inserts rows that don't already exist (matched by name).

import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";

const BASE = "http://localhost:4000";

async function isUp() {
  try {
    const r = await fetch(`${BASE}/api/health`);
    return r.ok;
  } catch {
    return false;
  }
}

async function startServer() {
  console.log("Starting server in background…");
  const p = spawn("node", ["server/index.js"], {
    stdio: "ignore",
    detached: true,
    env: { ...process.env, PORT: "4000" },
  });
  p.unref();
  for (let i = 0; i < 30; i++) {
    if (await isUp()) return p;
    await sleep(300);
  }
  throw new Error("Server didn't come up on :4000");
}

let token;
async function api(path, options = {}) {
  const res = await fetch(`${BASE}/api${path}`, {
    method: options.method || "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${options.method || "GET"} ${path}: ${res.status} ${text}`);
  }
  if (res.status === 204) return null;
  return res.json();
}

async function login() {
  const r = await api("/auth/login", {
    method: "POST",
    body: { email: "owner@securecrm.local", password: "owner123" },
  });
  token = r.token;
}

function daysFromNow(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

async function findOrCreate(listPath, predicate, createBody) {
  const items = await api(listPath);
  const found = items.find(predicate);
  if (found) return found;
  return api(listPath, { method: "POST", body: createBody });
}

async function seed() {
  console.log("Logging in…");
  await login();

  console.log("Customers…");
  const sharma = await findOrCreate(
    "/customers",
    (c) => c.name === "Sharma Electronics",
    {
      name: "Sharma Electronics",
      type: "commercial",
      phone: "9876543210",
      email: "raj@sharmaelec.in",
      gst_number: "27ABCDE1234F1Z5",
      billing_address: "Shop 12, MG Road, Pune 411001",
      notes: "Long-term customer · 5+ years",
    }
  );
  const patel = await findOrCreate(
    "/customers",
    (c) => c.name === "Patel Stores",
    {
      name: "Patel Stores",
      type: "commercial",
      phone: "9123456780",
      email: "amit@patelstores.in",
      gst_number: "27FGHIJ5678K2Z9",
      billing_address: "Plot 45, Chinchwad, Pune 411019",
    }
  );
  const kumar = await findOrCreate(
    "/customers",
    (c) => c.name === "Kumar Residence",
    {
      name: "Kumar Residence",
      type: "residential",
      phone: "9090909090",
      email: "suresh.kumar@gmail.com",
      billing_address: "Flat 502, Sky Towers, Hadapsar, Pune 411028",
    }
  );
  const mehta = await findOrCreate(
    "/customers",
    (c) => c.name === "Mehta Industries",
    {
      name: "Mehta Industries",
      type: "industrial",
      phone: "9011223344",
      email: "ops@mehtaind.in",
      gst_number: "27KLMNO9012P3Z1",
      billing_address: "Plot 8, Bhosari MIDC, Pune 411026",
    }
  );

  console.log("Sites…");
  const sharmaShop = await findOrCreate(
    `/sites?customer_id=${sharma.id}`,
    (s) => s.name === "Main Shop",
    {
      customer_id: sharma.id,
      name: "Main Shop",
      address: "Shop 12, MG Road, Pune 411001",
      contact_person: "Rajesh Sharma",
      contact_phone: "9876543210",
    }
  );
  await findOrCreate(
    `/sites?customer_id=${sharma.id}`,
    (s) => s.name === "Godown",
    {
      customer_id: sharma.id,
      name: "Godown",
      address: "Lane 3, Kothrud, Pune 411038",
      contact_person: "Pradeep",
      contact_phone: "9876543299",
    }
  );
  const patelWh = await findOrCreate(
    `/sites?customer_id=${patel.id}`,
    (s) => s.name === "Warehouse",
    {
      customer_id: patel.id,
      name: "Warehouse",
      address: "Plot 45, Chinchwad, Pune 411019",
      contact_person: "Amit Patel",
      contact_phone: "9123456780",
    }
  );
  const kumarHome = await findOrCreate(
    `/sites?customer_id=${kumar.id}`,
    (s) => s.name === "Home",
    {
      customer_id: kumar.id,
      name: "Home",
      address: "Flat 502, Sky Towers, Hadapsar, Pune 411028",
      contact_person: "Suresh Kumar",
      contact_phone: "9090909090",
    }
  );
  await findOrCreate(
    `/sites?customer_id=${mehta.id}`,
    (s) => s.name === "Factory Floor",
    {
      customer_id: mehta.id,
      name: "Factory Floor",
      address: "Plot 8, Bhosari MIDC, Pune 411026",
      contact_person: "Plant Manager",
      contact_phone: "9011223344",
    }
  );
  await findOrCreate(
    `/sites?customer_id=${mehta.id}`,
    (s) => s.name === "Admin Block",
    {
      customer_id: mehta.id,
      name: "Admin Block",
      address: "Plot 8, Bhosari MIDC, Pune 411026",
      contact_person: "HR Office",
      contact_phone: "9011223345",
    }
  );

  console.log("Products lookup…");
  const products = await api("/products");
  const dome = products.find((p) => p.sku === "CAM-2MP-DOME");
  const bullet = products.find((p) => p.sku === "CAM-2MP-BULLET");
  const ip4mp = products.find((p) => p.sku === "CAM-4MP-IP");
  const dvr4 = products.find((p) => p.sku === "DVR-4CH");
  const dvr8 = products.find((p) => p.sku === "DVR-8CH");
  const hdd1tb = products.find((p) => p.sku === "HDD-1TB");
  const cable = products.find((p) => p.sku === "CABLE-CCTV-90");

  console.log("Installations…");
  const installs = await api("/installations");
  if (!installs.find((i) => i.site_id === sharmaShop.id)) {
    await api("/installations", {
      method: "POST",
      body: {
        site_id: sharmaShop.id,
        installation_date: daysFromNow(-5),
        technician: "Vikram",
        paid_amount: 10000,
        payment_status: "partial",
        notes: "First-floor cameras pending — customer adding next month",
        items: [
          { product_id: dome.id, quantity: 4, unit_price: 1600, serial_numbers: "S001,S002,S003,S004" },
          { product_id: dvr4.id, quantity: 1, unit_price: 4500, serial_numbers: "DVR-VK-2026-12" },
          { product_id: cable.id, quantity: 1, unit_price: 2000 },
        ],
      },
    });
  }
  if (!installs.find((i) => i.site_id === patelWh.id)) {
    await api("/installations", {
      method: "POST",
      body: {
        site_id: patelWh.id,
        installation_date: daysFromNow(-30),
        technician: "Vikram",
        paid_amount: 32600,
        payment_status: "paid",
        notes: "Warehouse perimeter coverage. NVR remote-viewing setup done.",
        items: [
          { product_id: bullet.id, quantity: 8, unit_price: 1700, serial_numbers: "B101,B102,B103,B104,B105,B106,B107,B108" },
          { product_id: dvr8.id, quantity: 1, unit_price: 6200, serial_numbers: "DVR-PK-8CH-44" },
          { product_id: hdd1tb.id, quantity: 2, unit_price: 4000 },
        ],
      },
    });
  }
  if (!installs.find((i) => i.site_id === kumarHome.id)) {
    await api("/installations", {
      method: "POST",
      body: {
        site_id: kumarHome.id,
        installation_date: daysFromNow(-12),
        technician: "Anil",
        paid_amount: 0,
        payment_status: "pending",
        notes: "Apartment installation. Two-camera entry coverage.",
        items: [
          { product_id: dome.id, quantity: 2, unit_price: 1600, serial_numbers: "S105,S106" },
          { product_id: dvr4.id, quantity: 1, unit_price: 4500 },
        ],
      },
    });
  }

  console.log("AMC contracts…");
  const amcs = await api("/amc");
  if (!amcs.find((a) => a.site_id === sharmaShop.id)) {
    await api("/amc", {
      method: "POST",
      body: {
        site_id: sharmaShop.id,
        start_date: daysFromNow(-5),
        end_date: daysFromNow(360),
        amount: 3000,
        visits_per_year: 4,
        status: "active",
        notes: "Quarterly visits + 2 emergency callouts/year",
      },
    });
  }
  if (!amcs.find((a) => a.site_id === patelWh.id)) {
    await api("/amc", {
      method: "POST",
      body: {
        site_id: patelWh.id,
        start_date: daysFromNow(-359),
        end_date: daysFromNow(6),
        amount: 4500,
        visits_per_year: 4,
        status: "active",
        notes: "Renewal due — call customer this week",
      },
    });
  }

  console.log("Tickets…");
  const tickets = await api("/tickets");
  if (!tickets.find((t) => t.title.startsWith("DVR not booting"))) {
    await api("/tickets", {
      method: "POST",
      body: {
        site_id: patelWh.id,
        title: "DVR not booting after power cut",
        description: "Power supply seems OK; DVR shows red LED but no display.",
        priority: "urgent",
        status: "open",
      },
    });
  }
  if (!tickets.find((t) => t.title.startsWith("Camera 2 dark"))) {
    await api("/tickets", {
      method: "POST",
      body: {
        site_id: sharmaShop.id,
        title: "Camera 2 dark at night",
        description: "IR LEDs not turning on, day vision works fine.",
        priority: "high",
        status: "in_progress",
      },
    });
  }
  if (!tickets.find((t) => t.title.startsWith("Power supply"))) {
    const r = await api("/tickets", {
      method: "POST",
      body: {
        site_id: kumarHome.id,
        title: "Power supply replaced",
        description: "Original SMPS failed after voltage spike.",
        priority: "normal",
        status: "open",
        charge_amount: 900,
      },
    });
    await api(`/tickets/${r.id}`, {
      method: "PUT",
      body: { ...r, status: "resolved", resolution: "Replaced 12V 10A SMPS, charged ₹900 (out of warranty)." },
    });
  }

  console.log("Leads…");
  const leads = await api("/leads");
  if (!leads.find((l) => l.name === "Singh Trading")) {
    await api("/leads", {
      method: "POST",
      body: {
        name: "Singh Trading",
        phone: "9988776655",
        email: "manjeet@singhtrading.in",
        source: "Walk-in",
        requirement: "6 cameras + 8ch DVR for retail store",
        estimated_value: 28000,
        status: "new",
        next_follow_up: daysFromNow(1),
        address: "Shop 8, FC Road, Pune",
      },
    });
  }
  if (!leads.find((l) => l.name === "Iyer Bakery")) {
    await api("/leads", {
      method: "POST",
      body: {
        name: "Iyer Bakery",
        phone: "9876012345",
        source: "Reference",
        requirement: "4 IP cameras + NVR with mobile remote view",
        estimated_value: 42000,
        status: "quoted",
        next_follow_up: daysFromNow(3),
        address: "Aundh, Pune 411007",
      },
    });
  }
  if (!leads.find((l) => l.name === "Reddy Apartments")) {
    await api("/leads", {
      method: "POST",
      body: {
        name: "Reddy Apartments",
        phone: "9000111222",
        source: "JustDial",
        requirement: "12 cameras (society parking + lobby) + 16ch NVR",
        estimated_value: 95000,
        status: "negotiating",
        next_follow_up: daysFromNow(5),
        address: "Wakad, Pune 411057",
      },
    });
  }
  if (!leads.find((l) => l.name === "Joshi Clinic")) {
    await api("/leads", {
      method: "POST",
      body: {
        name: "Joshi Clinic",
        phone: "9123987654",
        source: "Phone",
        requirement: "2 dome cameras at reception",
        estimated_value: 8000,
        status: "contacted",
        next_follow_up: daysFromNow(2),
      },
    });
  }

  console.log("Stock adjustment to trigger low-stock alert…");
  const ipCam = (await api("/products?q=4MP%20IP")).find((p) => p.sku === "CAM-4MP-IP");
  if (ipCam && ipCam.stock_qty > 2) {
    await api(`/products/${ipCam.id}/stock`, {
      method: "POST",
      body: {
        change_qty: -(ipCam.stock_qty - 2),
        reason: "adjustment",
        notes: "Reconciled stock to physical count",
      },
    });
  }

  console.log("Demo data ready.");
}

const wasUp = await isUp();
if (!wasUp) await startServer();
try {
  await seed();
} catch (e) {
  console.error("Seed failed:", e);
  process.exit(1);
}
