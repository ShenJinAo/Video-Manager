import { Router, type IRouter } from "express";
import { eq, and, gte, lte, sql, type SQL } from "drizzle-orm";
import { db, snapshotsTable, camerasTable } from "@workspace/db";
import {
  ListSnapshotsQueryParams,
  ListSnapshotsResponse,
  DeleteSnapshotParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/snapshots", async (req, res): Promise<void> => {
  const query = ListSnapshotsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }
  const { cameraId, type, dateFrom, dateTo, page = 1, pageSize = 20 } = query.data;
  const conditions: SQL[] = [];
  if (cameraId != null) conditions.push(eq(snapshotsTable.cameraId, cameraId));
  if (type) conditions.push(eq(snapshotsTable.type, type));
  if (dateFrom) conditions.push(gte(snapshotsTable.createdAt, new Date(dateFrom)));
  if (dateTo) conditions.push(lte(snapshotsTable.createdAt, new Date(dateTo)));
  const where = conditions.length > 0 ? and(...conditions) : undefined;
  const [{ total }] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(snapshotsTable)
    .where(where);
  const offset = ((page ?? 1) - 1) * (pageSize ?? 20);
  const rows = await db
    .select({ snap: snapshotsTable, cameraName: camerasTable.name })
    .from(snapshotsTable)
    .leftJoin(camerasTable, eq(snapshotsTable.cameraId, camerasTable.id))
    .where(where)
    .orderBy(snapshotsTable.createdAt)
    .limit(pageSize ?? 20)
    .offset(offset);
  res.json(
    ListSnapshotsResponse.parse({
      items: rows.map(({ snap, cameraName }) => ({
        id: snap.id,
        cameraId: snap.cameraId,
        cameraName: cameraName ?? "未知摄像头",
        imageUrl: snap.imageUrl,
        type: snap.type,
        createdAt: snap.createdAt.toISOString(),
      })),
      total,
      page: page ?? 1,
      pageSize: pageSize ?? 20,
    }),
  );
});

router.delete("/snapshots/:id", async (req, res): Promise<void> => {
  const params = DeleteSnapshotParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db.delete(snapshotsTable).where(eq(snapshotsTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;
