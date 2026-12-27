const express = require('express')
const router = express.Router()
const Razorpay = require("razorpay");

router.post("/", async (req, res) => {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    return res.status(503).json({ error: "Payment service is not configured" });
  }

  const amount = Number(req.body.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ error: "Invalid payment amount" });
  }

  const instance = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET
  });

  const options = {
    amount: Math.round(amount * 100), // convert ₹ to paise
    currency: "INR",
    receipt: `receipt_order_${Date.now()}`,
  };

  try {
    const order = await instance.orders.create(options);
    res.json({
      id: order.id,
      order,
      razorpay_key: process.env.RAZORPAY_KEY_ID
    });
  } catch (err) {
    console.error("Order creation failed", err);
    res.status(500).send("Server Error");
  }
});

module.exports = router;
