import { pgTable, serial, text, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { instancesTable } from "./instances";

export const installedModsTable = pgTable("installed_mods", {
  id: serial("id").primaryKey(),
  instanceId: integer("instance_id").notNull().references(() => instancesTable.id, { onDelete: "cascade" }),
  modId: text("mod_id").notNull(),
  title: text("title").notNull(),
  version: text("version").notNull(),
  source: text("source").notNull().default("modrinth"),
  iconUrl: text("icon_url"),
  enabled: boolean("enabled").notNull().default(true),
  installedAt: timestamp("installed_at").notNull().defaultNow(),
});

export const insertInstalledModSchema = createInsertSchema(installedModsTable).omit({ id: true, installedAt: true });
export type InsertInstalledMod = z.infer<typeof insertInstalledModSchema>;
export type InstalledMod = typeof installedModsTable.$inferSelect;
