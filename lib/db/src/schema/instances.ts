import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const instancesTable = pgTable("instances", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  mcVersion: text("mc_version").notNull(),
  loader: text("loader").notNull().default("vanilla"),
  loaderVersion: text("loader_version"),
  icon: text("icon"),
  playTime: integer("play_time").notNull().default(0),
  lastPlayed: timestamp("last_played"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertInstanceSchema = createInsertSchema(instancesTable).omit({ id: true, createdAt: true, playTime: true, lastPlayed: true });
export type InsertInstance = z.infer<typeof insertInstanceSchema>;
export type Instance = typeof instancesTable.$inferSelect;
