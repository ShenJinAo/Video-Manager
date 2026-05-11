import { Router, type IRouter } from "express";
import { eq, sql, ilike, and, type SQL } from "drizzle-orm";
import { db, camerasTable, groupsTable, snapshotsTable, streamsTable, settingsTable } from "@workspace/db";
import {
  ListCamerasQueryParams,
  ListCamerasResponse,
  CreateCameraBody,
  GetCameraParams,
  GetCameraResponse,
  UpdateCameraParams,
  UpdateCameraBody,
  UpdateCameraResponse,
  DeleteCameraParams,
  TestCameraConnectionParams,
  TestCameraConnectionResponse,
  StartCameraStreamParams,
  StartCameraStreamResponse,
  StopCameraStreamParams,
  StopCameraStreamResponse,
  CaptureSnapshotParams,
  GetCameraStreamUrlsParams,
  GetCameraStreamUrlsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function buildRtsp(ip: string, port: number, username: string, channel: number) {
  return `rtsp://${username}:***@${ip}:${port}/Streaming/Channels/${channel}`;
}

async function cameraWithGroup(id: number) {
  const rows = await db
    .select({
      camera: camerasTable,
      groupName: groupsTable.name,
    })
    .from(camerasTable)
    .leftJoin(groupsTable, eq(camerasTable.groupId, groupsTable.id))
    .where(eq(camerasTable.id, id));
  if (rows.length === 0) return null;
  const { camera, groupName } = rows[0];
  return formatCamera(camera, groupName ?? null);
}

function formatCamera(camera: typeof camerasTable.$inferSelect, groupName: string | null) {
  return {
    id: camera.id,
    name: camera.name,
    ip: camera.ip,
    port: camera.port,
    username: camera.username,
    channel: camera.channel,
    rtspUrl: camera.rtspUrl ?? null,
    status: camera.status,
    streamPolicy: camera.streamPolicy,
    sourceType: camera.sourceType,
    groupId: camera.groupId ?? null,
    groupName: groupName ?? null,
    location: camera.location ?? null,
    remark: camera.remark ?? null,
    brand: camera.brand ?? null,
    model: camera.model ?? null,
    thumbnailUrl: camera.thumbnailUrl ?? null,
    lastOnlineAt: camera.lastOnlineAt?.toISOString() ?? null,
    createdAt: camera.createdAt.toISOString(),
  };
}

router.get("/cameras", async (req, res): Promise<void> => {
  const query = ListCamerasQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }
  const { groupId, status, search, page = 1, pageSize = 20 } = query.data;
  const conditions: SQL[] = [];
  if (groupId != null) conditions.push(eq(camerasTable.groupId, groupId));
  if (status) conditions.push(eq(camerasTable.status, status));
  if (search) conditions.push(ilike(camerasTable.name, `%${search}%`));
  const where = conditions.length > 0 ? and(...conditions) : undefined;
  const [{ total }] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(camerasTable)
    .where(where);
  const offset = ((page ?? 1) - 1) * (pageSize ?? 20);
  const rows = await db
    .select({ camera: camerasTable, groupName: groupsTable.name })
    .from(camerasTable)
    .leftJoin(groupsTable, eq(camerasTable.groupId, groupsTable.id))
    .where(where)
    .orderBy(camerasTable.createdAt)
    .limit(pageSize ?? 20)
    .offset(offset);
  res.json(
    ListCamerasResponse.parse({
      items: rows.map(({ camera, groupName }) => formatCamera(camera, groupName ?? null)),
      total,
      page: page ?? 1,
      pageSize: pageSize ?? 20,
    }),
  );
});

router.post("/cameras", async (req, res): Promise<void> => {
  const parsed = CreateCameraBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { password, ...rest } = parsed.data;
  const rtspUrl =
    rest.rtspUrl ?? buildRtsp(rest.ip, rest.port, rest.username, rest.channel ?? 101);
  const [camera] = await db
    .insert(camerasTable)
    .values({ ...rest, passwordHash: password ?? "", rtspUrl })
    .returning();
  const result = await cameraWithGroup(camera.id);
  res.status(201).json(result);
});

router.get("/cameras/:id", async (req, res): Promise<void> => {
  const params = GetCameraParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const result = await cameraWithGroup(params.data.id);
  if (!result) {
    res.status(404).json({ error: "摄像头不存在" });
    return;
  }
  res.json(GetCameraResponse.parse(result));
});

router.patch("/cameras/:id", async (req, res): Promise<void> => {
  const params = UpdateCameraParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateCameraBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { password, ...rest } = parsed.data as { password?: string } & Record<string, unknown>;
  const updateData: Record<string, unknown> = { ...rest };
  if (password) updateData.passwordHash = String(password);
  const [camera] = await db
    .update(camerasTable)
    .set(updateData)
    .where(eq(camerasTable.id, params.data.id))
    .returning();
  if (!camera) {
    res.status(404).json({ error: "摄像头不存在" });
    return;
  }
  const result = await cameraWithGroup(camera.id);
  res.json(UpdateCameraResponse.parse(result));
});

router.delete("/cameras/:id", async (req, res): Promise<void> => {
  const params = DeleteCameraParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db.delete(camerasTable).where(eq(camerasTable.id, params.data.id));
  res.sendStatus(204);
});

router.post("/cameras/:id/test", async (req, res): Promise<void> => {
  const params = TestCameraConnectionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [camera] = await db.select().from(camerasTable).where(eq(camerasTable.id, params.data.id));
  if (!camera) {
    res.status(404).json({ error: "摄像头不存在" });
    return;
  }
  // Simulate connection test
  const success = camera.status !== "error";
  res.json(
    TestCameraConnectionResponse.parse({
      success,
      message: success ? "连接成功，摄像头响应正常" : "连接失败，请检查IP和端口配置",
      latencyMs: success ? Math.floor(Math.random() * 80) + 20 : null,
    }),
  );
});

router.post("/cameras/:id/stream/start", async (req, res): Promise<void> => {
  const params = StartCameraStreamParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [camera] = await db
    .update(camerasTable)
    .set({ status: "streaming", lastOnlineAt: new Date() })
    .where(eq(camerasTable.id, params.data.id))
    .returning();
  if (!camera) {
    res.status(404).json({ error: "摄像头不存在" });
    return;
  }
  const result = await cameraWithGroup(camera.id);
  res.json(StartCameraStreamResponse.parse(result));
});

router.post("/cameras/:id/stream/stop", async (req, res): Promise<void> => {
  const params = StopCameraStreamParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [camera] = await db
    .update(camerasTable)
    .set({ status: "offline" })
    .where(eq(camerasTable.id, params.data.id))
    .returning();
  if (!camera) {
    res.status(404).json({ error: "摄像头不存在" });
    return;
  }
  const result = await cameraWithGroup(camera.id);
  res.json(StopCameraStreamResponse.parse(result));
});

router.post("/cameras/:id/snapshot", async (req, res): Promise<void> => {
  const params = CaptureSnapshotParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [camera] = await db.select().from(camerasTable).where(eq(camerasTable.id, params.data.id));
  if (!camera) {
    res.status(404).json({ error: "摄像头不存在" });
    return;
  }
  const [snap] = await db
    .insert(snapshotsTable)
    .values({
      cameraId: camera.id,
      imageUrl: `https://picsum.photos/seed/${camera.id}-${Date.now()}/320/180`,
      type: "manual",
    })
    .returning();
  res.status(201).json({
    id: snap.id,
    cameraId: snap.cameraId,
    cameraName: camera.name,
    imageUrl: snap.imageUrl,
    type: snap.type,
    createdAt: snap.createdAt.toISOString(),
  });
});

router.get("/cameras/:id/stream-urls", async (req, res): Promise<void> => {
  const params = GetCameraStreamUrlsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [camera] = await db.select().from(camerasTable).where(eq(camerasTable.id, params.data.id));
  if (!camera) {
    res.status(404).json({ error: "摄像头不存在" });
    return;
  }

  // Get ZLM host from settings
  const [zlmApiUrlRow] = await db.select().from(settingsTable).where(eq(settingsTable.key, "zlm_api_url"));
  const zlmApiUrl = zlmApiUrlRow?.value ?? "http://192.168.1.100:4000";
  let zlmHost = "192.168.1.100";
  let zlmHttpPort = 4000;
  try {
    const u = new URL(zlmApiUrl);
    zlmHost = u.hostname;
    zlmHttpPort = u.port ? parseInt(u.port, 10) : 4000;
  } catch {
    // keep defaults
  }

  const app = "live";

  // Look up the linked stream to get the actual streamId
  const [activeStream] = await db
    .select()
    .from(streamsTable)
    .where(eq(streamsTable.cameraId, camera.id));

  const streamId = activeStream?.streamId ?? `cam_${String(camera.id).padStart(3, "0")}`;
  const isStreaming = activeStream?.status === "pulling" || activeStream?.status === "idle";

  const rtspPort = 554;
  const rtmpPort = 1935;

  res.json(
    GetCameraStreamUrlsResponse.parse({
      cameraId: camera.id,
      cameraName: camera.name,
      app,
      streamId,
      rtsp: `rtsp://${zlmHost}:${rtspPort}/${app}/${streamId}`,
      rtmp: `rtmp://${zlmHost}:${rtmpPort}/${app}/${streamId}`,
      hls: `http://${zlmHost}:${zlmHttpPort}/${app}/${streamId}/hls.m3u8`,
      httpFlv: `http://${zlmHost}:${zlmHttpPort}/${app}/${streamId}.live.flv`,
      webrtc: `webrtc://${zlmHost}/${app}/${streamId}`,
      ts: `http://${zlmHost}:${zlmHttpPort}/${app}/${streamId}/hls.ts`,
      isStreaming,
    }),
  );
});

export default router;
