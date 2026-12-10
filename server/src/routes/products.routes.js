import { Router } from "express";
import { pool } from "../config/db.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();

const SORT_MAP = {
  newest: "p.created_at DESC",
  price_asc: "p.price_cents ASC",
  price_desc: "p.price_cents DESC",
};

router.get("/", async (req, res, next) => {
  try {
    const { search = "", category, minPrice, maxPrice, sort = "newest" } = req.query;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));
    const offset = (page - 1) * limit;

    const conditions = [];
    const params = [];

    if (search) {
      params.push(`%${search}%`);
      conditions.push(`(p.name ILIKE $${params.length} OR p.description ILIKE $${params.length})`);
    }
    if (category) {
      params.push(category);
      conditions.push(`c.slug = $${params.length}`);
    }
    if (minPrice) {
      params.push(Number(minPrice));
      conditions.push(`p.price_cents >= $${params.length}`);
    }
    if (maxPrice) {
      params.push(Number(maxPrice));
      conditions.push(`p.price_cents <= $${params.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const orderBy = SORT_MAP[sort] || SORT_MAP.newest;

    const countRes = await pool.query(
      `SELECT COUNT(*)::int AS total FROM products p LEFT JOIN categories c ON p.category_id = c.id ${where}`,
      params
    );

    params.push(limit, offset);
    const { rows } = await pool.query(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       ${where}
       ORDER BY ${orderBy}
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    res.json({ items: rows, total: countRes.rows[0].total, page, limit });
  } catch (err) {
    next(err);
  }
});

router.get("/:slug", async (req, res, next) => {
  try {
    const { rows } = await pool.query("SELECT * FROM products WHERE slug = $1", [req.params.slug]);
    if (!rows[0]) return res.status(404).json({ error: "Product not found" });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// Admin CRUD
router.post("/", requireAuth, requireRole("ADMIN"), async (req, res, next) => {
  try {
    const { categoryId, name, slug, description, priceCents, stockQty, imageUrl } = req.body;
    const { rows } = await pool.query(
      `INSERT INTO products (category_id, name, slug, description, price_cents, stock_qty, image_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [categoryId, name, slug, description, priceCents, stockQty, imageUrl]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
});

router.patch("/:id", requireAuth, requireRole("ADMIN"), async (req, res, next) => {
  try {
    const { priceCents, stockQty, name } = req.body;
    const { rows } = await pool.query(
      `UPDATE products
       SET name = COALESCE($1, name),
           price_cents = COALESCE($2, price_cents),
           stock_qty = COALESCE($3, stock_qty)
       WHERE id = $4 RETURNING *`,
      [name, priceCents, stockQty, req.params.id]
    );
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

export default router;