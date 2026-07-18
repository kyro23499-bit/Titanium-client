import { pgTable, serial, text, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const settingsTable = pgTable("settings", {
  id: serial("id").primaryKey(),
  allocatedRamMb: integer("allocated_ram_mb").notNull().default(2048),
  javaPath: text("java_path").notNull().default("java"),
  launcherTheme: text("launcher_theme").notNull().default("dark"),
  closeOnLaunch: boolean("close_on_launch").notNull().default(false),
  showSnapshots: boolean("show_snapshots").notNull().default(false),
  jvmArgs: text("jvm_args").notNull().default(""),
  gameDir: text("game_dir").notNull().default("~/.minecraft"),
});

export const insertSettingsSchema = createInsertSchema(settingsTable).omit({ id: true });
export type InsertSettings = z.infer<typeof insertSettingsSchema>;
export type Settings = typeof settingsTable.$inferSelect;
