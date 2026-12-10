import { Router } from "express";
import { pool } from "../config/db.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/", async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT ci.product_id, ci.quantity, p.name, p.slug, p.price_cents, p.stock_qty, p.image_url
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       WHERE ci.user_id = $1`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const { productId, quantity = 1 } = req.body;
    await pool.query(
      `INSERT INTO cart_items (user_id, product_id, quantity)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, product_id)
       DO UPDATE SET quantity = cart_items.quantity + EXCLUDED.quantity`,
      [req.user.id, productId, quantity]
    );
    res.status(201).json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.patch("/:productId", async (req, res, next) => {
  try {
    const { quantity } = req.body;
    if (quantity <= 0) {
      await pool.query("DELETE FROM cart_items WHERE user_id = $1 AND product_id = $2", [
        req.user.id,
        req.params.productId,
      ]);
    } else {
      await pool.query(
        "UPDATE cart_items SET quantity = $1 WHERE user_id = $2 AND product_id = $3",
        [quantity, req.user.id, req.params.productId]
      );
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.delete("/:productId", async (req, res, next) => {
  try {
    await pool.query("DELETE FROM cart_items WHERE user_id = $1 AND product_id = $2", [
      req.user.id,
      req.params.productId,
    ]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;