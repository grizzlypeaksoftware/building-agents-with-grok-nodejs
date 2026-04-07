// Chapter 11 — Agent State Machines
// Listing: Event-driven order processor with multiple event types and guards
// Run: node chapters/11-state-machines/02-order-processor.js

import { StateMachine } from "../../shared/state-machine.js";

function buildOrderProcessor() {
  const machine = new StateMachine({
    name: "order-processor",
    initialState: "PENDING",
    context: {
      orderId: null,
      items: [],
      total: 0,
      paymentAttempts: 0,
      shippingInfo: null,
      trackingNumber: null,
      notes: [],
    },
  });

  machine.addState("PENDING", {
    onEnter: async (ctx) => ctx.notes.push(`Order ${ctx.orderId} created`),
  });
  machine.addState("PAYMENT_PROCESSING", {
    onEnter: async (ctx) => {
      ctx.paymentAttempts++;
      ctx.notes.push(`Payment attempt ${ctx.paymentAttempts}`);
    },
  });
  machine.addState("PAID", { onEnter: async (ctx) => ctx.notes.push("Payment confirmed") });
  machine.addState("PAYMENT_FAILED", {
    onEnter: async (ctx) => ctx.notes.push(`Payment failed (attempt ${ctx.paymentAttempts})`),
  });
  machine.addState("SHIPPING", { onEnter: async (ctx) => ctx.notes.push("Order shipped") });
  machine.addState("DELIVERED", { onEnter: async (ctx) => ctx.notes.push("Order delivered") });
  machine.addState("CANCELLED", { onEnter: async (ctx) => ctx.notes.push("Order cancelled") });

  machine.addTransition({ from: "PENDING", to: "PAYMENT_PROCESSING", event: "submit_payment" });
  machine.addTransition({ from: "PENDING", to: "CANCELLED", event: "cancel" });
  machine.addTransition({ from: "PAYMENT_PROCESSING", to: "PAID", event: "payment_success" });
  machine.addTransition({
    from: "PAYMENT_PROCESSING",
    to: "PAYMENT_FAILED",
    event: "payment_failed",
  });

  machine.addTransition({
    from: "PAYMENT_FAILED",
    to: "PAYMENT_PROCESSING",
    event: "retry_payment",
    guard: async (ctx) => ctx.paymentAttempts < 3,
  });
  machine.addTransition({
    from: "PAYMENT_FAILED",
    to: "CANCELLED",
    event: "retry_payment",
    guard: async (ctx) => ctx.paymentAttempts >= 3,
  });
  machine.addTransition({ from: "PAYMENT_FAILED", to: "CANCELLED", event: "cancel" });

  machine.addTransition({
    from: "PAID",
    to: "SHIPPING",
    event: "ship_order",
    action: async (ctx, payload) => {
      ctx.trackingNumber = payload.trackingNumber;
      ctx.shippingInfo = payload.carrier;
    },
  });
  machine.addTransition({
    from: "PAID",
    to: "CANCELLED",
    event: "cancel",
    action: async (ctx) => ctx.notes.push("Refund initiated"),
  });
  machine.addTransition({ from: "SHIPPING", to: "DELIVERED", event: "delivery_confirmed" });

  return machine;
}

const machine = buildOrderProcessor();
machine.context.orderId = "ORD-12345";
machine.context.items = [{ name: "Widget", qty: 2, price: 29.99 }];
machine.context.total = 59.98;

machine.on("stateChange", ({ from, to, event }) => {
  console.log(`[${event}] ${from} → ${to}`);
});

await machine.start();
await machine.send("submit_payment");
await machine.send("payment_failed");
await machine.send("retry_payment");
await machine.send("payment_success");
await machine.send("ship_order", {
  trackingNumber: "1Z999AA10123456784",
  carrier: "UPS",
});
await machine.send("delivery_confirmed");

console.log("\nOrder history:");
for (const entry of machine.getHistory()) {
  console.log(
    `  ${entry.timestamp}: ${entry.from || "START"} → ${entry.to} [${entry.event}]`
  );
}

console.log("\nNotes:", machine.context.notes);
