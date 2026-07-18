import { Router } from "express";
import { db } from "@workspace/db";
import { newsTable } from "@workspace/db";

const router = Router();

router.get("/", async (_req, res) => {
  const news = await db.select().from(newsTable).orderBy(newsTable.date);
  res.json(news.map(n => ({ ...n, date: n.date.toISOString() })));
});

export default router;
