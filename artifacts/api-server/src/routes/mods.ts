import { Router } from "express";
import { db } from "@workspace/db";
import { installedModsTable, instancesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { AddModToInstanceBody } from "@workspace/api-zod";

const router = Router({ mergeParams: true });

// GET /instances/:id/mods
router.get("/instances/:id/mods", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const mods = await db.select().from(installedModsTable).where(eq(installedModsTable.instanceId, id));
  res.json(mods.map(m => ({ ...m, installedAt: m.installedAt.toISOString() })));
});

// POST /instances/:id/mods
router.post("/instances/:id/mods", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const parsed = AddModToInstanceBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const { modId, title, version, source, iconUrl } = parsed.data;
  const [mod] = await db.insert(installedModsTable).values({ instanceId: id, modId, title, version, source, iconUrl }).returning();
  res.status(201).json({ ...mod, installedAt: mod.installedAt.toISOString() });
});

// DELETE /instances/:id/mods/:modId
router.delete("/instances/:id/mods/:modId", async (req, res) => {
  const instanceId = parseInt(req.params.id);
  const modId = req.params.modId;
  if (isNaN(instanceId)) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(installedModsTable).where(
    and(eq(installedModsTable.instanceId, instanceId), eq(installedModsTable.modId, modId))
  );
  res.status(204).send();
});

// GET /mods/search — proxy Modrinth
router.get("/mods/search", async (req, res) => {
  const { query = "", version, category, loader, limit = "20", offset = "0" } = req.query as Record<string, string>;

  const facets: string[][] = [];
  if (version) facets.push([`versions:${version}`]);
  if (category) facets.push([`categories:${category}`]);
  if (loader) facets.push([`categories:${loader}`]);
  facets.push(["project_type:mod"]);

  const params = new URLSearchParams({
    query,
    limit,
    offset,
    facets: JSON.stringify(facets),
  });

  try {
    const r = await fetch(`https://api.modrinth.com/v2/search?${params}`, {
      headers: { "User-Agent": "TitaniumClient/1.0 (launcher)" },
    });
    const data = await r.json() as { hits: unknown[]; total_hits: number };
    const hits = (data.hits || []).map((h: Record<string, unknown>) => ({
      id: h.project_id,
      slug: h.slug,
      title: h.title,
      description: h.description,
      downloads: h.downloads,
      followers: h.follows,
      categories: h.categories,
      iconUrl: h.icon_url ?? null,
      source: "modrinth",
      loaders: h.loaders ?? [],
      versions: h.versions ?? [],
    }));
    res.json({ hits, totalHits: data.total_hits, limit: parseInt(limit), offset: parseInt(offset) });
  } catch {
    res.status(502).json({ hits: [], totalHits: 0, limit: parseInt(limit), offset: parseInt(offset) });
  }
});

// GET /mods/featured
router.get("/mods/featured", async (_req, res) => {
  const popular = [
    "fabric-api", "sodium", "lithium", "iris", "indium",
    "optifabric", "ferrite-core", "entityculling", "dynamic-fps", "lazydfu"
  ];
  try {
    const results = await Promise.allSettled(
      popular.map(slug =>
        fetch(`https://api.modrinth.com/v2/project/${slug}`, {
          headers: { "User-Agent": "TitaniumClient/1.0 (launcher)" },
        }).then(r => r.json())
      )
    );
    const mods = results
      .filter(r => r.status === "fulfilled")
      .map((r) => {
        const h = (r as PromiseFulfilledResult<Record<string, unknown>>).value;
        return {
          id: h.id,
          slug: h.slug,
          title: h.title,
          description: h.description,
          downloads: h.downloads,
          followers: h.followers,
          categories: h.categories,
          iconUrl: h.icon_url ?? null,
          source: "modrinth",
          loaders: h.loaders ?? [],
          versions: h.game_versions ?? [],
        };
      });
    res.json(mods);
  } catch {
    res.json([]);
  }
});

export default router;
