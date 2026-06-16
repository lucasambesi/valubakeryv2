import {
  boolean,
  integer,
  numeric,
  pgEnum,
  pgTable,
  text,
  uuid,
} from "drizzle-orm/pg-core";
import { baseColumns, softDelete } from "./_shared";
import { businesses } from "./auth";
import { events } from "./events";
import { recipes } from "./recipes";
import { supplies } from "./supplies";

export const pricingModeEnum = pgEnum("pricing_mode", ["markup", "margin"]);

export const products = pgTable("products", {
  ...baseColumns(),
  businessId: uuid("business_id")
    .notNull()
    .references(() => businesses.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  category: text("category"),
  description: text("description"),
  photo: text("photo"),
  published: boolean("published").notNull().default(false),
  pricingMode: pricingModeEnum("pricing_mode").notNull().default("markup"),
  pricingValue: numeric("pricing_value", { precision: 7, scale: 2 })
    .notNull()
    .default("0"),
  // null = producto normal; set = "box" de evento (E9)
  eventId: uuid("event_id").references(() => events.id),
  ...softDelete(),
});

export const productPresentations = pgTable("product_presentations", {
  ...baseColumns(),
  productId: uuid("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  laborMinutes: integer("labor_minutes").notNull().default(0),
  overheadPct: numeric("overhead_pct", { precision: 5, scale: 2 }),
  priceCents: integer("price_cents").notNull().default(0),
  quota: integer("quota"),
});

export const presentationRecipes = pgTable("presentation_recipes", {
  ...baseColumns(),
  presentationId: uuid("presentation_id")
    .notNull()
    .references(() => productPresentations.id, { onDelete: "cascade" }),
  recipeId: uuid("recipe_id")
    .notNull()
    .references(() => recipes.id),
  qty: numeric("qty", { precision: 12, scale: 3 }).notNull(),
  unit: text("unit").notNull(),
});

export const presentationSupplies = pgTable("presentation_supplies", {
  ...baseColumns(),
  presentationId: uuid("presentation_id")
    .notNull()
    .references(() => productPresentations.id, { onDelete: "cascade" }),
  supplyId: uuid("supply_id")
    .notNull()
    .references(() => supplies.id),
  qty: numeric("qty", { precision: 12, scale: 3 }).notNull(),
  unit: text("unit").notNull(),
});
