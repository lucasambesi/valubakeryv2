import { integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { baseColumns } from "./_shared";
import { businesses } from "./auth";

export const events = pgTable("events", {
  ...baseColumns(),
  businessId: uuid("business_id")
    .notNull()
    .references(() => businesses.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  occasion: text("occasion"),
  eventDate: timestamp("event_date", { mode: "date" }).notNull(),
  ordersOpenFrom: timestamp("orders_open_from", { mode: "date" }),
  ordersOpenUntil: timestamp("orders_open_until", { mode: "date" }),
  image: text("image"),
});

/** Calendario global de fechas sugeridas (Madre, Padre, etc.) — sin business_id. */
export const specialDates = pgTable("special_dates", {
  ...baseColumns(),
  name: text("name").notNull(),
  month: integer("month").notNull(),
  day: integer("day").notNull(),
});
