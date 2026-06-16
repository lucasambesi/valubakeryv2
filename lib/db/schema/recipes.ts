import {
  integer,
  numeric,
  pgEnum,
  pgTable,
  text,
  uuid,
} from "drizzle-orm/pg-core";
import { baseColumns, softDelete } from "./_shared";
import { businesses } from "./auth";
import { supplies } from "./supplies";

export const recipeKindEnum = pgEnum("recipe_kind", ["base", "final"]);

export const recipes = pgTable("recipes", {
  ...baseColumns(),
  businessId: uuid("business_id")
    .notNull()
    .references(() => businesses.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  category: text("category"),
  kind: recipeKindEnum("kind").notNull().default("final"),
  yieldQty: numeric("yield_qty", { precision: 12, scale: 3 }),
  yieldUnit: text("yield_unit"),
  prepMinutes: integer("prep_minutes").notNull().default(0),
  wastePct: numeric("waste_pct", { precision: 5, scale: 2 })
    .notNull()
    .default("0"),
  instructions: text("instructions"),
  photo: text("photo"),
  ...softDelete(),
});

export const recipeIngredients = pgTable("recipe_ingredients", {
  ...baseColumns(),
  recipeId: uuid("recipe_id")
    .notNull()
    .references(() => recipes.id, { onDelete: "cascade" }),
  supplyId: uuid("supply_id")
    .notNull()
    .references(() => supplies.id),
  qty: numeric("qty", { precision: 12, scale: 3 }).notNull(),
  unit: text("unit").notNull(),
  wastePct: numeric("waste_pct", { precision: 5, scale: 2 }),
});

/** Sub-recetas: una receta usa otra (qty en la unidad de rendimiento de la hija). */
export const recipeComponents = pgTable("recipe_components", {
  ...baseColumns(),
  parentRecipeId: uuid("parent_recipe_id")
    .notNull()
    .references(() => recipes.id, { onDelete: "cascade" }),
  childRecipeId: uuid("child_recipe_id")
    .notNull()
    .references(() => recipes.id),
  qty: numeric("qty", { precision: 12, scale: 3 }).notNull(),
  unit: text("unit").notNull(),
});
