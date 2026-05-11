import { Router, type IRouter } from "express";
import { eq, and, gte, lte, sql, type SQL } from "drizzle-orm";
import { db, logsTable } from "@workspace/db";
import { ListLogsQueryParams, ListLogsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/logs", async (req, res): Promise<void> => {
  const query = ListLogsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }
  const { userId, action, dateFrom, dateTo, page = 1, pageSize = 20 } = query.data;
  const conditions: SQL[] = [];
  if (userId != null) conditions.push(eq(logsTable.userId, userId));
  if (action) conditions.push(eq(logsTable.action, action));
  if (dateFrom) conditions.push(gte(logsTable.createdAt, new Date(dateFrom)));
  if (dateTo) conditions.push(lte(logsTable.createdAt, new Date(dateTo)));
  const where = conditions.length > 0 ? and(...conditions) : undefined;
  const [{ total }] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(logsTable)
    .where(where);
  const offset = ((page ?? 1) - 1) * (pageSize ?? 20);
  const rows = await db
    .select()
    .from(logsTable)
    .where(where)
    .orderBy(logsTable.createdAt)
    .limit(pageSize ?? 20)
    .offset(offset);
  res.json(
    ListLogsResponse.parse({
      items: rows.map((r) => ({
        id: r.id,
        userId: r.userId,
        username: r.username,
        action: r.action,
        target: r.target,
        ip: r.ip,
        detail: r.detail ?? null,
        createdAt: r.createdAt.toISOString(),
      })),
      total,
      page: page ?? 1,
      pageSize: pageSize ?? 20,
    }),
  );
});

export default router;
