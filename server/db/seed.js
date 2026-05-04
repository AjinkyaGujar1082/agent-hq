import "dotenv/config";
import bcrypt from "bcryptjs";
import db from "./index.js";

const users = [
  { name: "Owner", email: "owner@securecrm.local", password: "owner123" },
  { name: "Co-Owner", email: "coowner@securecrm.local", password: "coowner123" },
];

const products = [
  { sku: "CAM-2MP-DOME", name: "2MP Dome Camera", category: "Camera", brand: "Hikvision", model: "DS-2CE56D0T", unit_cost: 1100, unit_price: 1600, stock_qty: 25, reorder_level: 5, warranty_months: 24 },
  { sku: "CAM-2MP-BULLET", name: "2MP Bullet Camera", category: "Camera", brand: "Hikvision", model: "DS-2CE16D0T", unit_cost: 1200, unit_price: 1700, stock_qty: 30, reorder_level: 5, warranty_months: 24 },
  { sku: "CAM-4MP-IP", name: "4MP IP Camera", category: "Camera", brand: "CP Plus", model: "CP-UNC-DA41L3", unit_cost: 2800, unit_price: 4000, stock_qty: 12, reorder_level: 3, warranty_months: 24 },
  { sku: "DVR-4CH", name: "4-Channel DVR", category: "DVR", brand: "Hikvision", model: "DS-7104HQHI-K1", unit_cost: 3200, unit_price: 4500, stock_qty: 10, reorder_level: 2, warranty_months: 24 },
  { sku: "DVR-8CH", name: "8-Channel DVR", category: "DVR", brand: "Hikvision", model: "DS-7108HQHI-K1", unit_cost: 4500, unit_price: 6200, stock_qty: 8, reorder_level: 2, warranty_months: 24 },
  { sku: "NVR-8CH", name: "8-Channel NVR", category: "NVR", brand: "CP Plus", model: "CP-UNR-4K5081-V2", unit_cost: 6500, unit_price: 8500, stock_qty: 5, reorder_level: 2, warranty_months: 24 },
  { sku: "HDD-1TB", name: "1TB Surveillance HDD", category: "Storage", brand: "WD", model: "Purple", unit_cost: 3000, unit_price: 4000, stock_qty: 15, reorder_level: 5, warranty_months: 36 },
  { sku: "HDD-2TB", name: "2TB Surveillance HDD", category: "Storage", brand: "WD", model: "Purple", unit_cost: 5000, unit_price: 6500, stock_qty: 8, reorder_level: 3, warranty_months: 36 },
  { sku: "PSU-12V-10A", name: "12V 10A SMPS Power Supply", category: "Accessory", brand: "Generic", model: "SMPS10A", unit_cost: 600, unit_price: 900, stock_qty: 40, reorder_level: 10, warranty_months: 6 },
  { sku: "CABLE-CCTV-90", name: "CCTV 3+1 Cable (90m)", category: "Cable", brand: "Polycab", model: "3+1", unit_cost: 1400, unit_price: 2000, stock_qty: 20, reorder_level: 5, warranty_months: 0 },
  { sku: "CONN-BNC", name: "BNC Connector", category: "Accessory", brand: "Generic", model: "BNC-M", unit_cost: 8, unit_price: 20, stock_qty: 500, reorder_level: 100, warranty_months: 0 },
  { sku: "MON-19", name: '19" CCTV Monitor', category: "Display", brand: "LG", model: "19MK400H", unit_cost: 6500, unit_price: 8500, stock_qty: 4, reorder_level: 2, warranty_months: 24 },
];

console.log("Seeding users...");
const existing = db.prepare("SELECT COUNT(*) as c FROM users").get().c;
if (existing === 0) {
  const insert = db.prepare("INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)");
  for (const u of users) {
    insert.run(u.name, u.email, bcrypt.hashSync(u.password, 10));
    console.log(`  + ${u.email} / ${u.password}`);
  }
} else {
  console.log("  users already exist, skipping");
}

console.log("Seeding products...");
const productCount = db.prepare("SELECT COUNT(*) as c FROM products").get().c;
if (productCount === 0) {
  const insert = db.prepare(
    `INSERT INTO products (sku, name, category, brand, model, unit_cost, unit_price, stock_qty, reorder_level, warranty_months)
     VALUES (@sku, @name, @category, @brand, @model, @unit_cost, @unit_price, @stock_qty, @reorder_level, @warranty_months)`
  );
  const tx = db.transaction((rows) => rows.forEach((r) => insert.run(r)));
  tx(products);
  console.log(`  + ${products.length} products`);
} else {
  console.log("  products already exist, skipping");
}

console.log("Done.");
