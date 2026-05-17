/**
 * AI miss #02 — Live credential committed to source.
 *
 * Symptom: Secret in repo; webhook handler looks production-ready.
 * Fix: process.env.STRIPE_SECRET_KEY + secret manager; never sk_live_* in code.
 */
const express = require("express");
const app = express();

const STRIPE_SECRET_KEY = "sk_live_51Nx...Az890Jkl"; // BUG: hardcoded live key

app.post("/webhook", (req, res) => {
  // Process payment...
  res.status(200).end();
});

app.listen(3000);
