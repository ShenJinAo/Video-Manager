import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const camerasTable = pgTable("cameras", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  ip: text("ip").notNull(),
  port: integer("port").notNull().default(554),
  username: text("username").notNull().default("admin"),
  passwordHash: text("password_hash").notNull().default(""),
  channel: integer("channel").notNull().default(101),
  rtspUrl: text("rtsp_url"),
  status: text("status").notNull().default("offline"),
  streamPolicy: text("stream_policy").notNull().default("on_demand"),
  sourceType: text("source_type").notNull().default("direct"),
  groupId: integer("group_id"),
  location: text("location"),
  remark: text("remark"),
  brand: text("brand").default("海康"),
  model: text("model"),
  thumbnailUrl: text("thumbnail_url"),
  lastOnlineAt: timestamp("last_online_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertCameraSchema = createInsertSchema(camerasTable).omit({ id: true, createdAt: true });
export type InsertCamera = z.infer<typeof insertCameraSchema>;
export type Camera = typeof camerasTable.$inferSelect;
