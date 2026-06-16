import {
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { baseColumns, softDelete } from "./_shared";

export const roleEnum = pgEnum("role", ["owner", "employee"]);

export const businesses = pgTable("businesses", {
  ...baseColumns(),
  name: text("name").notNull(),
  ...softDelete(),
});

export const businessSettings = pgTable("business_settings", {
  businessId: uuid("business_id")
    .primaryKey()
    .references(() => businesses.id, { onDelete: "cascade" }),
  hourlyRateCents: integer("hourly_rate_cents").notNull().default(0),
  defaultOverheadPct: integer("default_overhead_pct").notNull().default(0),
  currency: text("currency").notNull().default("ARS"),
  priceRounding: integer("price_rounding").notNull().default(0),
});

export const users = pgTable("users", {
  ...baseColumns(),
  email: text("email").notNull().unique(),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name"),
});

export const businessMembers = pgTable(
  "business_members",
  {
    businessId: uuid("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: roleEnum("role").notNull(),
    joinedAt: timestamp("joined_at", { mode: "date" }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.businessId, t.userId] })],
);

export const invitations = pgTable("invitations", {
  ...baseColumns(),
  businessId: uuid("business_id")
    .notNull()
    .references(() => businesses.id, { onDelete: "cascade" }),
  email: text("email").notNull(),
  role: roleEnum("role").notNull(),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at", { mode: "date" }).notNull(),
  acceptedAt: timestamp("accepted_at", { mode: "date" }),
});

export const passwordResetTokens = pgTable("password_reset_tokens", {
  ...baseColumns(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at", { mode: "date" }).notNull(),
  usedAt: timestamp("used_at", { mode: "date" }),
});
