import { Router } from "express";
import path from "path";
import fs from "fs";

const router = Router();

// __dirname in compiled output = artifacts/api-server/dist/
// 3 levels up = workspace root
const RELEASE_DIR = path.resolve(__dirname, "../../../apps/electron-launcher/release");
const APPIMAGE_PATH = path.join(RELEASE_DIR, "TitaniumClient-1.0.0.AppImage");

router.get("/download/linux", (_req, res) => {
  if (!fs.existsSync(APPIMAGE_PATH)) {
    res.status(404).json({ error: "Linux build not found on this server." });
    return;
  }
  const stat = fs.statSync(APPIMAGE_PATH);
  res.setHeader("Content-Type", "application/octet-stream");
  res.setHeader("Content-Disposition", 'attachment; filename="TitaniumClient-1.0.0.AppImage"');
  res.setHeader("Content-Length", stat.size);
  fs.createReadStream(APPIMAGE_PATH).pipe(res);
});

router.get("/download", (_req, res) => {
  const linuxAvailable = fs.existsSync(APPIMAGE_PATH);
  const linuxSize = linuxAvailable ? fs.statSync(APPIMAGE_PATH).size : null;
  res.json({
    builds: [
      {
        platform: "linux",
        filename: "TitaniumClient-1.0.0.AppImage",
        available: linuxAvailable,
        size: linuxSize,
        url: "/api/download/linux",
      },
      { platform: "windows", filename: "TitaniumClient-Setup.exe", available: false, size: null, url: null },
      { platform: "macos",   filename: "TitaniumClient.dmg",        available: false, size: null, url: null },
    ],
  });
});

export default router;
