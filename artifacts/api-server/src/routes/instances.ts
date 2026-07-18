import { Router } from "express";
import { db } from "@workspace/db";
import { instancesTable, installedModsTable } from "@workspace/db";
import { eq, count } from "drizzle-orm";
import { CreateInstanceBody } from "@workspace/api-zod";

const router = Router();

async function instanceWithModCount(instance: typeof instancesTable.$inferSelect) {
  const [{ value }] = await db
    .select({ value: count() })
    .from(installedModsTable)
    .where(eq(installedModsTable.instanceId, instance.id));
  return {
    ...instance,
    createdAt: instance.createdAt.toISOString(),
    lastPlayed: instance.lastPlayed?.toISOString() ?? null,
    modCount: Number(value),
  };
}

// GET /instances
router.get("/", async (req, res) => {
  const rows = await db.select().from(instancesTable).orderBy(instancesTable.createdAt);
  const result = await Promise.all(rows.map(instanceWithModCount));
  res.json(result);
});

// POST /instances
router.post("/", async (req, res) => {
  const parsed = CreateInstanceBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const { name, mcVersion, loader, loaderVersion, icon } = parsed.data;
  const [row] = await db.insert(instancesTable).values({ name, mcVersion, loader, loaderVersion, icon }).returning();
  res.status(201).json(await instanceWithModCount(row));
});

// DELETE /instances/:id
router.delete("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(instancesTable).where(eq(instancesTable.id, id));
  res.status(204).send();
});

export default router;
