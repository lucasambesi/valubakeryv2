import {
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { baseColumns, softDelete } from "./_shared";
import { businesses } from "./auth";
import { events } from "./events";
import { productPresentations, products } from "./products";

export const productionStatusEnum = pgEnum("production_status", [
  "pending",
  "in_progress",
  "ready",
  "delivered",
  "cancelled",
]);
export const paymentStatusEnum = pgEnum("payment_status", [
  "unpaid",
  "deposit",
  "paid",
]);

export const customers = pgTable("customers", {
  ...baseColumns(),
  businessId: uuid("business_id")
    .notNull()
    .references(() => businesses.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  whatsapp: text("whatsapp"),
  notes: text("notes"),
  ...softDelete(),
});

export const orders = pgTable("orders", {
  ...baseColumns(),
  businessId: uuid("business_id")
    .notNull()
    .references(() => businesses.id, { onDelete: "cascade" }),
  customerId: uuid("customer_id").references(() => customers.id), // null = anónimo
  eventId: uuid("event_id").references(() => events.id), // null = pedido normal
  deliveryDate: timestamp("delivery_date", { mode: "date" }),
  productionStatus: productionStatusEnum("production_status")
    .notNull()
    .default("pending"),
  paymentStatus: paymentStatusEnum("payment_status").notNull().default("unpaid"),
  depositCents: integer("deposit_cents").notNull().default(0),
  totalCents: integer("total_cents").notNull().default(0),
  costSnapshotCents: integer("cost_snapshot_cents").notNull().default(0),
  notes: text("notes"),
});

export const orderItems = pgTable("order_items", {
  ...baseColumns(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  productId: uuid("product_id")
    .notNull()
    .references(() => products.id),
  presentationId: uuid("presentation_id")
    .notNull()
    .references(() => productPresentations.id),
  qty: integer("qty").notNull().default(1),
  unitPriceCents: integer("unit_price_cents").notNull().default(0),
  unitCostCents: integer("unit_cost_cents").notNull().default(0),
});
