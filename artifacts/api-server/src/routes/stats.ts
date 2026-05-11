import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, camerasTable, streamsTable, snapshotsTable, groupsTable } from "@workspace/db";
import { GetDashboardStatsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/stats/dashboard", async (_req, res): Promise<void> => {
  const [cameraStats] = await db
    .select({
      total: sql<number>`count(*)::int`,
      online: sql<number>`count(*) filter (where status = 'online')::int`,
      offline: sql<number>`count(*) filter (where status = 'offline')::int`,
      error: sql<number>`count(*) filter (where status = 'error')::int`,
    })
    .from(camerasTable);

  const [{ activeStreams }] = await db
    .select({ activeStreams: sql<number>`count(*) filter (where status != 'idle')::int` })
    .from(streamsTable);

  const [{ totalSnapshots }] = await db
    .select({ totalSnapshots: sql<number>`count(*)::int` })
    .from(snapshotsTable);

  const [{ totalGroups }] = await db
    .select({ totalGroups: sql<number>`count(*)::int` })
    .from(groupsTable);

  const groupCounts = await db
    .select({
      groupName: groupsTable.name,
      count: sql<number>`count(${camerasTable.id})::int`,
    })
    .from(groupsTable)
    .leftJoin(camerasTable, eq(camerasTable.groupId, groupsTable.id))
    .groupBy(groupsTable.id, groupsTable.name)
    .orderBy(groupsTable.name);

  // Generate fake 24-hour timeline data
  const statusTimeline = Array.from({ length: 24 }, (_, i) => {
    const hour = String(i).padStart(2, "0") + ":00";
    const online = Math.floor((cameraStats.online ?? 0) * (0.7 + Math.random() * 0.3));
    const offline = (cameraStats.total ?? 0) - online;
    return { hour, online, offline };
  });

  res.json(
    GetDashboardStatsResponse.parse({
      totalCameras: cameraStats.total ?? 0,
      onlineCameras: cameraStats.online ?? 0,
      offlineCameras: cameraStats.offline ?? 0,
      errorCameras: cameraStats.error ?? 0,
      activeStreams: activeStreams ?? 0,
      totalSnapshots: totalSnapshots ?? 0,
      totalGroups: totalGroups ?? 0,
      camerasByGroup: groupCounts.map((g) => ({
        groupName: g.groupName,
        count: g.count,
      })),
      statusTimeline,
    }),
  );
});

export default router;
