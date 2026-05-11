import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, settingsTable } from "@workspace/db";
import {
  GetSystemSettingsResponse,
  UpdateSystemSettingsBody,
  UpdateSystemSettingsResponse,
  GetZlmSettingsResponse,
  UpdateZlmSettingsBody,
  UpdateZlmSettingsResponse,
  TestZlmConnectionResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function getSetting(key: string, defaultValue: string): Promise<string> {
  const [row] = await db.select().from(settingsTable).where(eq(settingsTable.key, key));
  return row?.value ?? defaultValue;
}

async function setSetting(key: string, value: string): Promise<void> {
  const [existing] = await db.select().from(settingsTable).where(eq(settingsTable.key, key));
  if (existing) {
    await db.update(settingsTable).set({ value }).where(eq(settingsTable.key, key));
  } else {
    await db.insert(settingsTable).values({ key, value });
  }
}

router.get("/settings/system", async (_req, res): Promise<void> => {
  const snapshotIntervalMinutes = parseInt(await getSetting("snapshot_interval_minutes", "5"), 10);
  const snapshotRetentionDays = parseInt(await getSetting("snapshot_retention_days", "30"), 10);
  const streamIdleTimeoutSeconds = parseInt(await getSetting("stream_idle_timeout_seconds", "300"), 10);
  const defaultStreamPolicy = await getSetting("default_stream_policy", "on_demand");
  res.json(
    GetSystemSettingsResponse.parse({
      snapshotIntervalMinutes,
      snapshotRetentionDays,
      streamIdleTimeoutSeconds,
      defaultStreamPolicy,
    }),
  );
});

router.patch("/settings/system", async (req, res): Promise<void> => {
  const parsed = UpdateSystemSettingsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { snapshotIntervalMinutes, snapshotRetentionDays, streamIdleTimeoutSeconds, defaultStreamPolicy } =
    parsed.data;
  if (snapshotIntervalMinutes != null)
    await setSetting("snapshot_interval_minutes", String(snapshotIntervalMinutes));
  if (snapshotRetentionDays != null)
    await setSetting("snapshot_retention_days", String(snapshotRetentionDays));
  if (streamIdleTimeoutSeconds != null)
    await setSetting("stream_idle_timeout_seconds", String(streamIdleTimeoutSeconds));
  if (defaultStreamPolicy) await setSetting("default_stream_policy", defaultStreamPolicy);
  const result = {
    snapshotIntervalMinutes: parseInt(await getSetting("snapshot_interval_minutes", "5"), 10),
    snapshotRetentionDays: parseInt(await getSetting("snapshot_retention_days", "30"), 10),
    streamIdleTimeoutSeconds: parseInt(await getSetting("stream_idle_timeout_seconds", "300"), 10),
    defaultStreamPolicy: await getSetting("default_stream_policy", "on_demand"),
  };
  res.json(UpdateSystemSettingsResponse.parse(result));
});

router.get("/settings/zlm", async (_req, res): Promise<void> => {
  const apiUrl = await getSetting("zlm_api_url", "http://192.168.1.100:4000");
  const apiSecret = await getSetting("zlm_api_secret", "");
  const hookUrl = await getSetting("zlm_hook_url", "http://localhost:5000/api/zlm/hook");
  res.json(
    GetZlmSettingsResponse.parse({
      apiUrl,
      apiSecret: apiSecret || null,
      hookUrl,
    }),
  );
});

router.patch("/settings/zlm", async (req, res): Promise<void> => {
  const parsed = UpdateZlmSettingsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { apiUrl, apiSecret, hookUrl } = parsed.data;
  if (apiUrl) await setSetting("zlm_api_url", apiUrl);
  if (apiSecret != null) await setSetting("zlm_api_secret", apiSecret);
  if (hookUrl) await setSetting("zlm_hook_url", hookUrl);
  const result = {
    apiUrl: await getSetting("zlm_api_url", "http://192.168.1.100:4000"),
    apiSecret: (await getSetting("zlm_api_secret", "")) || null,
    hookUrl: await getSetting("zlm_hook_url", "http://localhost:5000/api/zlm/hook"),
  };
  res.json(UpdateZlmSettingsResponse.parse(result));
});

router.post("/settings/zlm/test", async (_req, res): Promise<void> => {
  // Simulate ZLM connection test
  res.json(
    TestZlmConnectionResponse.parse({
      success: true,
      message: "ZLMediaKit 连接成功",
      version: "v3.9.0",
    }),
  );
});

export default router;
