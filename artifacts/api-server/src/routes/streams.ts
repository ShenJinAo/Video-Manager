import { Router, type IRouter } from "express";
import { eq, ilike } from "drizzle-orm";
import { db, streamsTable, camerasTable } from "@workspace/db";
import {
  ListStreamsQueryParams,
  ListStreamsResponse,
  StopStreamParams,
  KickStreamViewersParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function formatStream(stream: typeof streamsTable.$inferSelect) {
  let cameraName: string | null = null;
  if (stream.cameraId) {
    const [cam] = await db.select().from(camerasTable).where(eq(camerasTable.id, stream.cameraId));
    cameraName = cam?.name ?? null;
  }
  return {
    id: stream.id,
    app: stream.app,
    streamId: stream.streamId,
    cameraId: stream.cameraId ?? null,
    cameraName,
    status: stream.status,
    codec: stream.codec ?? null,
    resolution: stream.resolution ?? null,
    bitrate: stream.bitrate ?? null,
    fps: stream.fps ?? null,
    viewers: stream.viewers,
    durationSeconds: stream.durationSeconds,
    createdAt: stream.createdAt.toISOString(),
  };
}

router.get("/streams", async (req, res): Promise<void> => {
  const query = ListStreamsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }
  let streams = await db.select().from(streamsTable).orderBy(streamsTable.createdAt);
  if (query.data.search) {
    const s = query.data.search.toLowerCase();
    streams = streams.filter(
      (st) => st.streamId.toLowerCase().includes(s) || st.app.toLowerCase().includes(s),
    );
  }
  const result = await Promise.all(streams.map(formatStream));
  res.json(ListStreamsResponse.parse(result));
});

router.post("/streams/:id/stop", async (req, res): Promise<void> => {
  const params = StopStreamParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db.update(streamsTable).set({ status: "idle", viewers: 0 }).where(eq(streamsTable.id, params.data.id));
  res.sendStatus(204);
});

router.post("/streams/:id/kick", async (req, res): Promise<void> => {
  const params = KickStreamViewersParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db.update(streamsTable).set({ viewers: 0 }).where(eq(streamsTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;
