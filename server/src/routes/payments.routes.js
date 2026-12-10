import express, { Router } from "express";
import Stripe from "stripe";
import { pool } from "../config/db.js";
import { requireAuth } from "../middleware/auth.js";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const router = Router();

router.post("/create-intent", requireAuth, express.json(), async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      "SELECT id, total_cents, status FROM orders WHERE id = $1 AND user_id = $2",
      [req.body.orderId, req.user.id]
    );
    const order = rows[0];
    if (!order || order.status !== "PENDING") {
      return res.status(400).json({ error: "Invalid order for payment" });
    }

    const intent = await stripe.paymentIntents.create({
      amount: order.total_cents,
      currency: "usd",
      metadata: { orderId: order.id },
    });

    res.json({ clientSecret: intent.client_secret });
  } catch (err) {
    next(err);
  }
});

// Must receive RAW body (mounted BEFORE express.json() in app.js)
export async function stripeWebhookHandler(req, res) {
  const sig = req.headers["stripe-signature"];
  let event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === "payment_intent.succeeded") {
    const pi = event.data.object;
    const orderId = pi.metadata?.orderId;

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const insertRes = await client.query(
        `INSERT INTO payments (order_id, provider_payment_id, amount_cents, status)
         VALUES ($1, $2, $3, 'SUCCEEDED')
         ON CONFLICT (provider_payment_id) DO NOTHING
         RETURNING id`,
        [orderId, pi.id, pi.amount]
      );
      if (insertRes.rowCount > 0) {
        await client.query("UPDATE orders SET status = 'PAID' WHERE id = $1", [orderId]);
      }
      await client.query("COMMIT");
    } catch (e) {
      await client.query("ROLLBACK");
      return res.status(500).json({ error: e.message });
    } finally {
      client.release();
    }
  }

  res.json({ received: true });
}

export default router;