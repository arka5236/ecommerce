import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import bcrypt from "bcrypt";
import { pool } from "../src/config/db.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function run() {
  const sql = fs.readFileSync(path.join(__dirname, "001_init.sql"), "utf8");
  await pool.query(sql);

  const adminHash = await bcrypt.hash("Admin@1234", 12);
  await pool.query(
    `INSERT INTO users (email, password_hash, full_name, role)
     VALUES ($1, $2, 'Store Admin', 'ADMIN')
     ON CONFLICT (email) DO NOTHING`,
    ["admin@store.com", adminHash]
  );

  await pool.query(`
    INSERT INTO categories (name, slug) VALUES
      ('Electronics', 'electronics'),
      ('Apparel', 'apparel'),
      ('Accessories', 'accessories')
    ON CONFLICT (slug) DO NOTHING
  `);

  const products = [
    ["electronics", "ANC Wireless Headphones", "anc-headphones", "30h battery, Bluetooth 5.3", 8999, 25, "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600"],
    ["electronics", "Mechanical Keyboard 75%", "mech-keyboard-75", "Hot-swappable tactile switches", 11999, 15, "https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?w=600"],
    ["apparel", "Heavyweight Cotton Hoodie", "cotton-hoodie", "380 GSM organic brushed cotton", 4499, 40, "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=600"],
    ["accessories", "Minimalist Leather Backpack", "leather-backpack", "Fits 16-inch laptops", 7499, 18, "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600"],
  ];

  for (const [catSlug, name, slug, desc, price, stock, img] of products) {
    await pool.query(
      `INSERT INTO products (category_id, name, slug, description, price_cents, stock_qty, image_url)
       VALUES ((SELECT id FROM categories WHERE slug = $1), $2, $3, $4, $5, $6, $7)
       ON CONFLICT (slug) DO NOTHING`,
      [catSlug, name, slug, desc, price, stock, img]
    );
  }
  console.log("Migration & seed complete.");
  await pool.end();
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});