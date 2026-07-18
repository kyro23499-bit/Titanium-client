import { Router } from "express";
import { db } from "@workspace/db";
import { accountsTable, instancesTable, installedModsTable } from "@workspace/db";
import { eq, count, desc } from "drizzle-orm";

const router = Router();

router.get("/", async (_req, res) => {
  const [accountCount] = await db.select({ value: count() }).from(accountsTable);
  const [instanceCount] = await db.select({ value: count() }).from(instancesTable);
  const [modCount] = await db.select({ value: count() }).from(installedModsTable);

  const activeAccounts = await db.select().from(accountsTable).where(eq(accountsTable.isActive, true)).limit(1);
  const activeAccount = activeAccounts[0] ?? null;

  const recentInstanceRows = await db.select().from(instancesTable).orderBy(desc(instancesTable.createdAt)).limit(3);
  const recentInstances = await Promise.all(recentInstanceRows.map(async (inst) => {
    const [{ value }] = await db.select({ value: count() }).from(installedModsTable).where(eq(installedModsTable.instanceId, inst.id));
    return {
      ...inst,
      createdAt: inst.createdAt.toISOString(),
      lastPlayed: inst.lastPlayed?.toISOString() ?? null,
      modCount: Number(value),
    };
  }));

  res.json({
    totalAccounts: Number(accountCount.value),
    totalInstances: Number(instanceCount.value),
    totalMods: Number(modCount.value),
    activeAccount: activeAccount ? { ...activeAccount, createdAt: activeAccount.createdAt.toISOString() } : null,
    recentInstances,
  });
});

export default router;
