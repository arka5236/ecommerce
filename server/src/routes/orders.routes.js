import { Router } from "express";
import { pool } from "../config/db.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

router.post("/checkout", async (req, res, next) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const { rows: cart } = await client.query(
      "SELECT product_id, quantity FROM cart_items WHERE user_id = $1 ORDER BY product_id ASC",
      [req.user.id]
    );
    if (!cart.length) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "Cart is empty" });
    }

    let totalCents = 0;
    const lockedItems = [];

    for (const item of cart) {
      const { rows } = await client.query(
        "SELECT id, price_cents, stock_qty FROM products WHERE id = $1 FOR UPDATE",
        [item.product_id]
      );
      const product = rows[0];
      if (!product || product.stock_qty < item.quantity) {
        await client.query("ROLLBACK");
        return res.status(409).json({ error: `Insufficient stock for product ${item.product_id}` });
      }
      totalCents += product.price_cents * item.quantity;
      lockedItems.push({ ...item, unitPriceCents: product.price_cents });
    }

    const { rows: orderRows } = await client.query(
      `INSERT INTO orders (user_id, status, total_cents, shipping_address)
       VALUES ($1, 'PENDING', $2, $3) RETURNING *`,
      [req.user.id, totalCents, JSON.stringify(req.body.shippingAddress || {})]
    );
    const order = orderRows[0];

    for (const item of lockedItems) {
      await client.query(
        `INSERT INTO order_items (order_id, product_id, quantity, unit_price_cents)
         VALUES ($1, $2, $3, $4)`,
        [order.id, item.product_id, item.quantity, item.unitPriceCents]
      );
      await client.query(
        "UPDATE products SET stock_qty = stock_qty - $1 WHERE id = $2",
        [item.quantity, item.product_id]
      );
    }

    await client.query("DELETE FROM cart_items WHERE user_id = $1", [req.user.id]);
    await client.query("COMMIT");

    res.status(201).json(order);
  } catch (err) {
    await client.query("ROLLBACK");
    next(err);
  } finally {
    client.release();
  }
});

router.get("/my", async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      "SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC",
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.patch("/:id/status", requireRole("ADMIN"), async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      "UPDATE orders SET status = $1 WHERE id = $2 RETURNING *",
      [req.body.status, req.params.id]
    );
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

export default router;