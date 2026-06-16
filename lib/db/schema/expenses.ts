import {
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { baseColumns } from "./_shared";
import { businesses } from "./auth";
import { purchases } from "./supplies";

export const expenseSourceEnum = pgEnum("expense_source", [
  "manual",
  "purchase",
]);

export const expenseCategories = pgTable("expense_categories", {
  ...baseColumns(),
  businessId: uuid("business_id")
    .notNull()
    .references(() => businesses.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
});

export const expenses = pgTable("expenses", {
  ...baseColumns(),
  businessId: uuid("business_id")
    .notNull()
    .references(() => businesses.id, { onDelete: "cascade" }),
  date: timestamp("date", { mode: "date" }).notNull().defaultNow(),
  description: text("description").notNull(),
  amountCents: integer("amount_cents").notNull(),
  categoryId: uuid("category_id").references(() => expenseCategories.id),
  // las compras de E5 crean un expense con source='purchase'
  source: expenseSourceEnum("source").notNull().default("manual"),
  sourcePurchaseId: uuid("source_purchase_id").references(() => purchases.id),
});
