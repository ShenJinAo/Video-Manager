import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const streamsTable = pgTable("streams", {
  id: serial("id").primaryKey(),
  app: text("app").notNull().default("live"),
  streamId: text("stream_id").notNull(),
  cameraId: integer("camera_id"),
  status: text("status").notNull().default("idle"),
  codec: text("codec"),
  resolution: text("resolution"),
  bitrate: integer("bitrate"),
  fps: integer("fps"),
  viewers: integer("viewers").notNull().default(0),
  durationSeconds: integer("duration_seconds").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertStreamSchema = createInsertSchema(streamsTable).omit({ id: true, createdAt: true });
export type InsertStream = z.infer<typeof insertStreamSchema>;
export type Stream = typeof streamsTable.$inferSelect;
