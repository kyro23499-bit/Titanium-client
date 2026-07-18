import { Router } from "express";
import { db } from "@workspace/db";
import { accountsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  CreateAccountBody,
} from "@workspace/api-zod";

const router = Router();

// GET /accounts
router.get("/", async (req, res) => {
  const accounts = await db.select().from(accountsTable).orderBy(accountsTable.createdAt);
  res.json(accounts.map(a => ({
    ...a,
    createdAt: a.createdAt.toISOString(),
  })));
});

// POST /accounts
router.post("/", async (req, res) => {
  const parsed = CreateAccountBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { username, type = "local", skinColor } = parsed.data;
  const [account] = await db.insert(accountsTable).values({ username, type, skinColor }).returning();
  res.status(201).json({ ...account, createdAt: account.createdAt.toISOString() });
});

// DELETE /accounts/:id
router.delete("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(accountsTable).where(eq(accountsTable.id, id));
  res.status(204).send();
});

// PUT /accounts/:id/activate
router.put("/:id/activate", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  // deactivate all
  await db.update(accountsTable).set({ isActive: false });
  const [account] = await db.update(accountsTable).set({ isActive: true }).where(eq(accountsTable.id, id)).returning();
  if (!account) { res.status(404).json({ error: "Account not found" }); return; }
  res.json({ ...account, createdAt: account.createdAt.toISOString() });
});

export default router;
