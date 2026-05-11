import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, groupsTable, camerasTable } from "@workspace/db";
import {
  CreateGroupBody,
  UpdateGroupParams,
  UpdateGroupBody,
  DeleteGroupParams,
  ListGroupsResponse,
  UpdateGroupResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function groupWithCount(id: number) {
  const [group] = await db.select().from(groupsTable).where(eq(groupsTable.id, id));
  if (!group) return null;
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(camerasTable)
    .where(eq(camerasTable.groupId, id));
  return {
    ...group,
    cameraCount: count,
    description: group.description ?? null,
    parentId: group.parentId ?? null,
    createdAt: group.createdAt.toISOString(),
  };
}

router.get("/groups", async (_req, res): Promise<void> => {
  const groups = await db.select().from(groupsTable).orderBy(groupsTable.createdAt);
  const counts = await db
    .select({ groupId: camerasTable.groupId, count: sql<number>`count(*)::int` })
    .from(camerasTable)
    .groupBy(camerasTable.groupId);
  const countMap = new Map(counts.map((c) => [c.groupId, c.count]));
  const result = groups.map((g) => ({
    id: g.id,
    name: g.name,
    description: g.description ?? null,
    parentId: g.parentId ?? null,
    cameraCount: countMap.get(g.id) ?? 0,
    createdAt: g.createdAt.toISOString(),
  }));
  res.json(ListGroupsResponse.parse(result));
});

router.post("/groups", async (req, res): Promise<void> => {
  const parsed = CreateGroupBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [group] = await db.insert(groupsTable).values(parsed.data).returning();
  const g = await groupWithCount(group.id);
  res.status(201).json(g);
});

router.patch("/groups/:id", async (req, res): Promise<void> => {
  const params = UpdateGroupParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateGroupBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [group] = await db
    .update(groupsTable)
    .set(parsed.data)
    .where(eq(groupsTable.id, params.data.id))
    .returning();
  if (!group) {
    res.status(404).json({ error: "分组不存在" });
    return;
  }
  const g = await groupWithCount(group.id);
  res.json(UpdateGroupResponse.parse(g));
});

router.delete("/groups/:id", async (req, res): Promise<void> => {
  const params = DeleteGroupParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db.delete(groupsTable).where(eq(groupsTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;
