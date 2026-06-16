import {
  boolean,
  integer,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { baseColumns, softDelete } from "./_shared";
import { businesses } from "./auth";

export const supplyKindEnum = pgEnum("supply_kind", ["ingredient", "packaging"]);
export const baseUnitEnum = pgEnum("base_unit", ["g", "ml", "unit", "cm"]);
export const costModeEnum = pgEnum("cost_mode", ["last", "avg"]);
export const stockReasonEnum = pgEnum("stock_reason", [
  "purchase",
  "order",
  "adjustment",
]);

export const supplyCategories = pgTable("supply_categories", {
  ...baseColumns(),
  businessId: uuid("business_id")
    .notNull()
    .references(() => businesses.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  kind: supplyKindEnum("kind").notNull().default("ingredient"),
});

export const supplies = pgTable("supplies", {
  ...baseColumns(),
  businessId: uuid("business_id")
    .notNull()
    .references(() => businesses.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  categoryId: uuid("category_id").references(() => supplyCategories.id),
  baseUnit: baseUnitEnum("base_unit").notNull(),
  currentCostCents: integer("current_cost_cents").notNull().default(0),
  costMode: costModeEnum("cost_mode").notNull().default("last"),
  defaultWastePct: numeric("default_waste_pct", { precision: 5, scale: 2 })
    .notNull()
    .default("0"),
  tracksStock: boolean("tracks_stock").notNull().default(false),
  stockQty: numeric("stock_qty", { precision: 12, scale: 3 })
    .notNull()
    .default("0"),
  lowStockThreshold: numeric("low_stock_threshold", { precision: 12, scale: 3 }),
  photo: text("photo"),
  ...softDelete(),
});

export const purchases = pgTable("purchases", {
  ...baseColumns(),
  businessId: uuid("business_id")
    .notNull()
    .references(() => businesses.id, { onDelete: "cascade" }),
  date: timestamp("date", { mode: "date" }).notNull().defaultNow(),
  supplierName: text("supplier_name"),
  totalCents: integer("total_cents").notNull().default(0),
  note: text("note"),
});

export const purchaseItems = pgTable("purchase_items", {
  ...baseColumns(),
  purchaseId: uuid("purchase_id")
    .notNull()
    .references(() => purchases.id, { onDelete: "cascade" }),
  supplyId: uuid("supply_id")
    .notNull()
    .references(() => supplies.id),
  qty: numeric("qty", { precision: 12, scale: 3 }).notNull(),
  unit: text("unit").notNull(),
  pricePaidCents: integer("price_paid_cents").notNull(),
});

export const supplyPriceHistory = pgTable("supply_price_history", {
  ...baseColumns(),
  supplyId: uuid("supply_id")
    .notNull()
    .references(() => supplies.id, { onDelete: "cascade" }),
  costCents: integer("cost_cents").notNull(),
  effectiveDate: timestamp("effective_date", { mode: "date" })
    .notNull()
    .defaultNow(),
  sourcePurchaseId: uuid("source_purchase_id").references(() => purchases.id),
});

export const stockMovements = pgTable("stock_movements", {
  ...baseColumns(),
  supplyId: uuid("supply_id")
    .notNull()
    .references(() => supplies.id, { onDelete: "cascade" }),
  qtyDelta: numeric("qty_delta", { precision: 12, scale: 3 }).notNull(),
  reason: stockReasonEnum("reason").notNull(),
  refId: uuid("ref_id"),
});
