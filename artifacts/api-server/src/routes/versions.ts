import { Router } from "express";

const router = Router();

// Curated version list from 1.8.9 to 1.26.2
const VERSIONS = [
  // 1.26.x
  { id: "1.26.2", type: "release", releaseDate: "2026-06-10", supported: true, loaders: ["vanilla", "fabric", "neoforge"] },
  { id: "1.26.1", type: "release", releaseDate: "2026-05-01", supported: true, loaders: ["vanilla", "fabric", "neoforge"] },
  { id: "1.26.0", type: "release", releaseDate: "2026-04-01", supported: true, loaders: ["vanilla", "fabric", "neoforge"] },
  // 1.21.x
  { id: "1.21.4", type: "release", releaseDate: "2024-12-03", supported: true, loaders: ["vanilla", "fabric", "forge", "neoforge"] },
  { id: "1.21.3", type: "release", releaseDate: "2024-11-13", supported: true, loaders: ["vanilla", "fabric", "neoforge"] },
  { id: "1.21.1", type: "release", releaseDate: "2024-08-08", supported: true, loaders: ["vanilla", "fabric", "forge", "neoforge"] },
  { id: "1.21", type: "release", releaseDate: "2024-06-13", supported: true, loaders: ["vanilla", "fabric", "forge", "neoforge"] },
  // 1.20.x
  { id: "1.20.6", type: "release", releaseDate: "2024-04-29", supported: true, loaders: ["vanilla", "fabric", "neoforge"] },
  { id: "1.20.4", type: "release", releaseDate: "2023-12-07", supported: true, loaders: ["vanilla", "fabric", "forge", "neoforge"] },
  { id: "1.20.2", type: "release", releaseDate: "2023-09-25", supported: true, loaders: ["vanilla", "fabric", "forge", "neoforge"] },
  { id: "1.20.1", type: "release", releaseDate: "2023-06-12", supported: true, loaders: ["vanilla", "fabric", "forge", "neoforge"] },
  { id: "1.20", type: "release", releaseDate: "2023-06-07", supported: true, loaders: ["vanilla", "fabric", "forge"] },
  // 1.19.x
  { id: "1.19.4", type: "release", releaseDate: "2023-03-14", supported: true, loaders: ["vanilla", "fabric", "forge"] },
  { id: "1.19.2", type: "release", releaseDate: "2022-08-05", supported: true, loaders: ["vanilla", "fabric", "forge"] },
  { id: "1.19", type: "release", releaseDate: "2022-06-07", supported: true, loaders: ["vanilla", "fabric", "forge"] },
  // 1.18.x
  { id: "1.18.2", type: "release", releaseDate: "2022-02-28", supported: true, loaders: ["vanilla", "fabric", "forge"] },
  { id: "1.18.1", type: "release", releaseDate: "2021-12-10", supported: true, loaders: ["vanilla", "fabric", "forge"] },
  // 1.17.x
  { id: "1.17.1", type: "release", releaseDate: "2021-07-06", supported: true, loaders: ["vanilla", "fabric", "forge"] },
  // 1.16.x
  { id: "1.16.5", type: "release", releaseDate: "2021-01-15", supported: true, loaders: ["vanilla", "fabric", "forge"] },
  { id: "1.16.4", type: "release", releaseDate: "2020-11-02", supported: true, loaders: ["vanilla", "fabric", "forge"] },
  // 1.15.x
  { id: "1.15.2", type: "release", releaseDate: "2020-01-21", supported: true, loaders: ["vanilla", "fabric", "forge"] },
  // 1.14.x
  { id: "1.14.4", type: "release", releaseDate: "2019-07-19", supported: true, loaders: ["vanilla", "fabric", "forge"] },
  // 1.13.x
  { id: "1.13.2", type: "release", releaseDate: "2018-10-22", supported: true, loaders: ["vanilla"] },
  // 1.12.x
  { id: "1.12.2", type: "release", releaseDate: "2017-09-18", supported: true, loaders: ["vanilla", "forge"] },
  { id: "1.12.1", type: "release", releaseDate: "2017-08-03", supported: true, loaders: ["vanilla", "forge"] },
  { id: "1.12", type: "release", releaseDate: "2017-06-02", supported: true, loaders: ["vanilla", "forge"] },
  // 1.11.x
  { id: "1.11.2", type: "release", releaseDate: "2017-01-05", supported: true, loaders: ["vanilla", "forge"] },
  // 1.10.x
  { id: "1.10.2", type: "release", releaseDate: "2016-07-05", supported: true, loaders: ["vanilla", "forge"] },
  // 1.9.x
  { id: "1.9.4", type: "release", releaseDate: "2016-05-10", supported: true, loaders: ["vanilla", "forge"] },
  // 1.8.x
  { id: "1.8.9", type: "release", releaseDate: "2015-12-09", supported: true, loaders: ["vanilla", "forge"] },
  { id: "1.8.8", type: "release", releaseDate: "2015-09-16", supported: true, loaders: ["vanilla", "forge"] },
];

// Snapshots (hidden by default)
const SNAPSHOTS = [
  { id: "26w24a", type: "snapshot", releaseDate: "2026-06-12", supported: true, loaders: ["vanilla"] },
  { id: "26w20a", type: "snapshot", releaseDate: "2026-05-15", supported: true, loaders: ["vanilla"] },
  { id: "25w45a", type: "snapshot", releaseDate: "2025-11-05", supported: true, loaders: ["vanilla"] },
  { id: "24w50a", type: "snapshot", releaseDate: "2024-12-11", supported: true, loaders: ["vanilla"] },
];

router.get("/", (_req, res) => {
  res.json([...VERSIONS, ...SNAPSHOTS]);
});

export default router;
