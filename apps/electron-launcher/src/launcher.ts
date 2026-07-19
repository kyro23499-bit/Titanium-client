/**
 * Titanium Client — Native Minecraft Launcher
 * Uses only Node.js built-ins. No external launcher library needed.
 */

import { app } from 'electron';
import path from 'path';
import fs from 'fs';
import https from 'https';
import { createHash } from 'crypto';
import { spawn } from 'child_process';
import { execSync } from 'child_process';
import { pipeline } from 'stream';
import { promisify } from 'util';
import { createWriteStream } from 'fs';
import AdmZip from 'adm-zip';

const streamPipeline = promisify(pipeline);

const MANIFEST_URL = 'https://piston-meta.mojang.com/mc/game/version_manifest_v2.json';

// ── Types ───────────────────────────────────────────────────────────────────

export interface LaunchConfig {
  username: string;
  mcVersion: string;
  loader: 'vanilla' | 'fabric' | 'forge' | 'neoforge';
  loaderVersion?: string;
  allocatedRamMb: number;
  javaPath?: string;
  jvmArgs?: string;
}

export type ProgressCallback = (data: { type: string; task: number; total: number; text?: string }) => void;
export type DataCallback = (line: string) => void;
export type CloseCallback = (code: number | null) => void;

// ── Helpers ─────────────────────────────────────────────────────────────────

function getJson(url: string): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { 'User-Agent': 'TitaniumClient/2.4' } }, (res) => {
      // Follow redirects
      if (res.statusCode === 301 || res.statusCode === 302) {
        getJson(res.headers.location!).then(resolve).catch(reject);
        return;
      }
      let data = '';
      res.on('data', (chunk: Buffer) => { data += chunk.toString(); });
      res.on('end', () => {
        try { resolve(JSON.parse(data)); } catch (e) { reject(e); }
      });
    });
    req.on('error', reject);
  });
}

function downloadFile(url: string, dest: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (fs.existsSync(dest)) { resolve(); return; }
    fs.mkdirSync(path.dirname(dest), { recursive: true });

    const follow = (u: string): void => {
      https.get(u, { headers: { 'User-Agent': 'TitaniumClient/2.4' } }, (res) => {
        if (res.statusCode === 301 || res.statusCode === 302) {
          follow(res.headers.location!); return;
        }
        const ws = createWriteStream(dest);
        streamPipeline(res, ws).then(resolve).catch((e) => { fs.unlinkSync(dest); reject(e); });
      }).on('error', reject);
    };
    follow(url);
  });
}

function usernameToUuid(username: string): string {
  const hash = createHash('md5').update('OfflinePlayer:' + username).digest('hex');
  return [hash.slice(0, 8), hash.slice(8, 12), hash.slice(12, 16), hash.slice(16, 20), hash.slice(20, 32)].join('-');
}

function osName(): 'windows' | 'osx' | 'linux' {
  if (process.platform === 'win32') return 'windows';
  if (process.platform === 'darwin') return 'osx';
  return 'linux';
}

// ── Java check ───────────────────────────────────────────────────────────────

export function checkJava(): { available: boolean; version?: string } {
  try {
    const output = execSync('java -version 2>&1', { encoding: 'utf-8', timeout: 5000 });
    const match = output.match(/version "([^"]+)"/);
    return { available: true, version: match?.[1] ?? 'unknown' };
  } catch {
    return { available: false };
  }
}

// ── Main launch function ──────────────────────────────────────────────────────

export async function launchMinecraft(
  config: LaunchConfig,
  onProgress: ProgressCallback,
  onData: DataCallback,
  onClose: CloseCallback,
): Promise<void> {
  const gameRoot = path.join(app.getPath('userData'), 'minecraft');
  const versionsDir = path.join(gameRoot, 'versions');
  const librariesDir = path.join(gameRoot, 'libraries');
  const assetsDir = path.join(gameRoot, 'assets');

  // 1. Fetch version manifest
  onProgress({ type: 'manifest', task: 0, total: 1, text: 'Fetching version list...' });
  const manifest = await getJson(MANIFEST_URL) as { versions: Array<{ id: string; url: string }> };
  const versionMeta = manifest.versions.find(v => v.id === config.mcVersion);
  if (!versionMeta) throw new Error(`Version ${config.mcVersion} not found`);

  // 2. Fetch version JSON
  onProgress({ type: 'version', task: 0, total: 1, text: `Loading ${config.mcVersion} metadata...` });
  const versionDir = path.join(versionsDir, config.mcVersion);
  fs.mkdirSync(versionDir, { recursive: true });
  const versionJsonPath = path.join(versionDir, `${config.mcVersion}.json`);
  if (!fs.existsSync(versionJsonPath)) {
    const versionJson = await getJson(versionMeta.url);
    fs.writeFileSync(versionJsonPath, JSON.stringify(versionJson, null, 2));
  }
  const versionJson = JSON.parse(fs.readFileSync(versionJsonPath, 'utf-8')) as {
    mainClass: string;
    minecraftArguments?: string;
    arguments?: { game?: unknown[]; jvm?: unknown[] };
    downloads: { client: { url: string; sha1: string } };
    libraries: Array<{
      name: string;
      downloads?: { artifact?: { path: string; url: string; sha1: string }; classifiers?: Record<string, { path: string; url: string }> };
      rules?: Array<{ action: string; os?: { name: string } }>;
      natives?: Record<string, string>;
    }>;
    assetIndex: { id: string; url: string; sha1: string };
    assets: string;
    id: string;
  };

  // 3. Download client JAR
  onProgress({ type: 'client', task: 0, total: 1, text: 'Downloading client...' });
  const clientJar = path.join(versionDir, `${config.mcVersion}.jar`);
  await downloadFile(versionJson.downloads.client.url, clientJar);
  onProgress({ type: 'client', task: 1, total: 1, text: 'Client ready.' });

  // 4. Download libraries
  const currentOs = osName();
  const validLibs: string[] = [];
  const nativePaths: string[] = [];
  const nativesDir = path.join(versionDir, 'natives');
  fs.mkdirSync(nativesDir, { recursive: true });

  const filteredLibs = versionJson.libraries.filter(lib => {
    if (!lib.rules) return true;
    let allowed = false;
    for (const rule of lib.rules) {
      const osMatch = !rule.os || rule.os.name === currentOs;
      if (rule.action === 'allow' && osMatch) allowed = true;
      if (rule.action === 'disallow' && osMatch) allowed = false;
    }
    return allowed;
  });

  onProgress({ type: 'libraries', task: 0, total: filteredLibs.length, text: 'Downloading libraries...' });
  let libCount = 0;

  for (const lib of filteredLibs) {
    // Regular artifact
    if (lib.downloads?.artifact?.url) {
      const art = lib.downloads.artifact;
      const dest = path.join(librariesDir, art.path);
      await downloadFile(art.url, dest);
      validLibs.push(dest);
    }

    // Natives
    if (lib.natives?.[currentOs] && lib.downloads?.classifiers) {
      const nativeKey = lib.natives[currentOs].replace('${arch}', process.arch === 'x64' ? '64' : '32');
      const nativeArt = lib.downloads.classifiers[nativeKey];
      if (nativeArt) {
        const dest = path.join(librariesDir, nativeArt.path);
        await downloadFile(nativeArt.url, dest);
        nativePaths.push(dest);
        // Extract natives
        try {
          const zip = new AdmZip(dest);
          zip.getEntries().forEach((entry) => {
            if (!entry.isDirectory && !entry.entryName.startsWith('META-INF') &&
               (entry.entryName.endsWith('.dll') || entry.entryName.endsWith('.so') || entry.entryName.endsWith('.dylib'))) {
              zip.extractEntryTo(entry.entryName, nativesDir, false, true);
            }
          });
        } catch { /* skip extraction errors */ }
      }
    }

    libCount++;
    onProgress({ type: 'libraries', task: libCount, total: filteredLibs.length, text: `Library ${libCount}/${filteredLibs.length}` });
  }

  // 5. Download asset index
  onProgress({ type: 'assets-index', task: 0, total: 1, text: 'Fetching asset index...' });
  const assetIndexDir = path.join(assetsDir, 'indexes');
  fs.mkdirSync(assetIndexDir, { recursive: true });
  const assetIndexPath = path.join(assetIndexDir, `${versionJson.assets}.json`);
  if (!fs.existsSync(assetIndexPath)) {
    const assetIndex = await getJson(versionJson.assetIndex.url);
    fs.writeFileSync(assetIndexPath, JSON.stringify(assetIndex));
  }

  // 6. Download assets (batched, skip if already present)
  const assetIndex = JSON.parse(fs.readFileSync(assetIndexPath, 'utf-8')) as {
    objects: Record<string, { hash: string; size: number }>;
  };
  const assetObjects = Object.values(assetIndex.objects);
  const assetObjectsDir = path.join(assetsDir, 'objects');
  fs.mkdirSync(assetObjectsDir, { recursive: true });

  onProgress({ type: 'assets', task: 0, total: assetObjects.length, text: 'Downloading assets...' });
  let assetCount = 0;

  // Download assets in batches of 10 for speed
  const BATCH = 10;
  for (let i = 0; i < assetObjects.length; i += BATCH) {
    const batch = assetObjects.slice(i, i + BATCH);
    await Promise.all(batch.map(async (obj) => {
      const prefix = obj.hash.slice(0, 2);
      const dest = path.join(assetObjectsDir, prefix, obj.hash);
      await downloadFile(`https://resources.download.minecraft.net/${prefix}/${obj.hash}`, dest);
    }));
    assetCount += batch.length;
    if (assetCount % 100 === 0 || assetCount >= assetObjects.length) {
      onProgress({ type: 'assets', task: assetCount, total: assetObjects.length, text: `Assets ${assetCount}/${assetObjects.length}` });
    }
  }

  // 7. Build classpath
  const classpath = [...validLibs, clientJar].join(process.platform === 'win32' ? ';' : ':');
  const uuid = usernameToUuid(config.username);

  // 8. Build JVM + game args
  const jvmArgs: string[] = [
    `-Xmx${config.allocatedRamMb}M`,
    `-Xms${Math.min(512, Math.floor(config.allocatedRamMb / 4))}M`,
    `-Djava.library.path=${nativesDir}`,
    `-Dminecraft.launcher.brand=titanium-client`,
    `-Dminecraft.launcher.version=2.4`,
    `-cp`, classpath,
  ];

  if (config.jvmArgs) {
    jvmArgs.push(...config.jvmArgs.split(' ').filter(Boolean));
  }

  const gameArgs: string[] = [
    versionJson.mainClass,
    '--username', config.username,
    '--version', config.mcVersion,
    '--gameDir', gameRoot,
    '--assetsDir', assetsDir,
    '--assetIndex', versionJson.assets,
    '--uuid', uuid,
    '--accessToken', 'offline',
    '--userType', 'legacy',
    '--versionType', 'release',
  ];

  // Handle legacy vs modern argument format
  if (versionJson.minecraftArguments) {
    // Old format (pre-1.13): parse the template string
    const legacyArgs = versionJson.minecraftArguments
      .replace('${auth_player_name}', config.username)
      .replace('${version_name}', config.mcVersion)
      .replace('${game_directory}', gameRoot)
      .replace('${assets_root}', assetsDir)
      .replace('${assets_index_name}', versionJson.assets)
      .replace('${auth_uuid}', uuid)
      .replace('${auth_access_token}', 'offline')
      .replace('${user_type}', 'legacy')
      .split(' ');
    gameArgs.splice(1, gameArgs.length - 1, ...legacyArgs);
  }

  const fullArgs = [...jvmArgs, ...gameArgs];
  const javaExe = config.javaPath || 'java';

  onProgress({ type: 'launch', task: 1, total: 1, text: 'Launching Minecraft...' });

  const child = spawn(javaExe, fullArgs, { cwd: gameRoot, detached: false });
  child.stdout?.on('data', (data: Buffer) => onData(data.toString()));
  child.stderr?.on('data', (data: Buffer) => onData(data.toString()));
  child.on('close', (code) => onClose(code));
  child.on('error', (err) => {
    onData(`Error launching: ${err.message}`);
    onClose(-1);
  });
}
