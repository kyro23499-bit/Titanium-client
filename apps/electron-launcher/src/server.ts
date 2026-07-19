import express from 'express';
import cors from 'cors';
import path from 'path';
import http from 'http';
import https from 'https';
import Store from 'electron-store';
import { app as electronApp, ipcMain } from 'electron';
import { launchMinecraft, checkJava } from './launcher';

function httpsGet(url: string): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { 'User-Agent': 'TitaniumClient/2.4' } }, (res) => {
      if (res.statusCode === 301 || res.statusCode === 302) {
        httpsGet(res.headers.location!).then(resolve).catch(reject); return;
      }
      let data = '';
      res.on('data', (chunk: Buffer) => { data += chunk.toString(); });
      res.on('end', () => { try { resolve(JSON.parse(data)); } catch (e) { reject(e); } });
    });
    req.on('error', reject);
  });
}

// ── Types ──────────────────────────────────────────────────────────────────

interface Account {
  id: number;
  username: string;
  type: 'local' | 'offline';
  skinColor: string | null;
  isActive: boolean;
  createdAt: string;
}

interface GameInstance {
  id: number;
  name: string;
  mcVersion: string;
  loader: 'vanilla' | 'fabric' | 'forge' | 'neoforge';
  loaderVersion: string | null;
  icon: string | null;
  playTime: number;
  lastPlayed: string | null;
  modCount: number;
  createdAt: string;
}

interface InstalledMod {
  id: number;
  instanceId: number;
  modId: string;
  title: string;
  version: string;
  source: 'modrinth' | 'curseforge';
  iconUrl: string | null;
  enabled: boolean;
  installedAt: string;
}

interface Settings {
  allocatedRamMb: number;
  javaPath: string;
  launcherTheme: 'dark' | 'darker' | 'amoled';
  closeOnLaunch: boolean;
  showSnapshots: boolean;
  jvmArgs: string;
  gameDir: string;
}

interface NewsItem {
  id: number;
  title: string;
  summary: string;
  imageUrl: string | null;
  date: string;
  category: 'update' | 'feature' | 'community' | 'security';
  url: string | null;
}

// ── Store ──────────────────────────────────────────────────────────────────

const store = new Store<{
  accounts: Account[];
  instances: GameInstance[];
  mods: InstalledMod[];
  settings: Settings;
  nextId: { accounts: number; instances: number; mods: number };
}>({
  defaults: {
    accounts: [],
    instances: [],
    mods: [],
    settings: {
      allocatedRamMb: 2048,
      javaPath: 'java',
      launcherTheme: 'dark',
      closeOnLaunch: false,
      showSnapshots: false,
      jvmArgs: '',
      gameDir: path.join(electronApp.getPath('userData'), 'minecraft'),
    },
    nextId: { accounts: 1, instances: 1, mods: 1 },
  },
});

function nextId(type: 'accounts' | 'instances' | 'mods'): number {
  const ids = store.get('nextId');
  const id = ids[type];
  store.set('nextId', { ...ids, [type]: id + 1 });
  return id;
}

// ── Static news (bundled) ──────────────────────────────────────────────────

const NEWS: NewsItem[] = [
  { id: 1, title: 'Titanium Client 2.4 Released', summary: 'Major update: faster mod loading, new account switcher UI, and full 1.26.2 support out of the box.', imageUrl: null, date: new Date(Date.now() - 2 * 86400000).toISOString(), category: 'update', url: null },
  { id: 2, title: 'Modrinth Integration Upgraded', summary: 'Search now supports 500k+ mods with real-time version compatibility filtering.', imageUrl: null, date: new Date(Date.now() - 5 * 86400000).toISOString(), category: 'feature', url: null },
  { id: 3, title: 'Community Modpack Spotlight: Titanium Tech', summary: 'The community-built tech modpack for 1.26.2 with Create, Applied Energistics, and more.', imageUrl: null, date: new Date(Date.now() - 10 * 86400000).toISOString(), category: 'community', url: null },
  { id: 4, title: 'Security Update: Account Isolation', summary: 'Improved local account sandboxing. Update recommended for all users.', imageUrl: null, date: new Date(Date.now() - 14 * 86400000).toISOString(), category: 'security', url: null },
];

// Active game processes (instanceId → pid)
const activeProcesses = new Map<number, boolean>();

// ── Express app ────────────────────────────────────────────────────────────

export async function startServer(): Promise<number> {
  const app = express();
  app.use(cors());
  app.use(express.json());

  // Serve built frontend static files
  const frontendDir = path.join(__dirname, '..', 'frontend');
  app.use(express.static(frontendDir));

  // ── Health ────────────────────────────────────────────────────────────────
  app.get('/api/healthz', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // ── Accounts ──────────────────────────────────────────────────────────────
  app.get('/api/accounts', (_req, res) => {
    res.json(store.get('accounts'));
  });

  app.post('/api/accounts', (req, res) => {
    const { username, type = 'local', skinColor } = req.body as Partial<Account>;
    if (!username || username.length < 3 || username.length > 16) {
      res.status(400).json({ error: 'Username must be 3-16 characters' }); return;
    }
    const account: Account = {
      id: nextId('accounts'),
      username,
      type: (type as Account['type']) || 'local',
      skinColor: skinColor ?? null,
      isActive: store.get('accounts').length === 0, // first account is active
      createdAt: new Date().toISOString(),
    };
    store.set('accounts', [...store.get('accounts'), account]);
    res.status(201).json(account);
  });

  app.delete('/api/accounts/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const accounts = store.get('accounts').filter(a => a.id !== id);
    store.set('accounts', accounts);
    res.status(204).send();
  });

  app.put('/api/accounts/:id/activate', (req, res) => {
    const id = parseInt(req.params.id);
    const accounts = store.get('accounts').map(a => ({ ...a, isActive: a.id === id }));
    store.set('accounts', accounts);
    const account = accounts.find(a => a.id === id);
    if (!account) { res.status(404).json({ error: 'Not found' }); return; }
    res.json(account);
  });

  // ── Instances ─────────────────────────────────────────────────────────────
  app.get('/api/instances', (_req, res) => {
    const instances = store.get('instances');
    const mods = store.get('mods');
    res.json(instances.map(i => ({
      ...i,
      modCount: mods.filter(m => m.instanceId === i.id).length,
    })));
  });

  app.post('/api/instances', (req, res) => {
    const { name, mcVersion, loader, loaderVersion, icon } = req.body as Partial<GameInstance>;
    if (!name || !mcVersion || !loader) {
      res.status(400).json({ error: 'name, mcVersion, loader required' }); return;
    }
    const instance: GameInstance = {
      id: nextId('instances'),
      name,
      mcVersion,
      loader: loader as GameInstance['loader'],
      loaderVersion: loaderVersion ?? null,
      icon: icon ?? null,
      playTime: 0,
      lastPlayed: null,
      modCount: 0,
      createdAt: new Date().toISOString(),
    };
    store.set('instances', [...store.get('instances'), instance]);
    res.status(201).json(instance);
  });

  app.delete('/api/instances/:id', (req, res) => {
    const id = parseInt(req.params.id);
    store.set('instances', store.get('instances').filter(i => i.id !== id));
    store.set('mods', store.get('mods').filter(m => m.instanceId !== id));
    res.status(204).send();
  });

  // ── Instance launch ───────────────────────────────────────────────────────
  app.post('/api/instances/:id/launch', async (req, res) => {
    const id = parseInt(req.params.id);
    const instance = store.get('instances').find(i => i.id === id);
    if (!instance) { res.status(404).json({ error: 'Instance not found' }); return; }
    if (activeProcesses.get(id)) { res.status(409).json({ error: 'Already running' }); return; }

    const accounts = store.get('accounts');
    const activeAccount = accounts.find(a => a.isActive) ?? accounts[0];
    if (!activeAccount) { res.status(400).json({ error: 'No account selected' }); return; }

    const java = checkJava();
    if (!java.available) {
      res.status(400).json({ error: 'Java not found. Please install Java 17 or newer.' }); return;
    }

    const settings = store.get('settings');

    res.json({ success: true, message: 'Launching…' });

    activeProcesses.set(id, true);

    // Update lastPlayed
    store.set('instances', store.get('instances').map(i =>
      i.id === id ? { ...i, lastPlayed: new Date().toISOString() } : i
    ));

    launchMinecraft(
      {
        username: activeAccount.username,
        mcVersion: instance.mcVersion,
        loader: instance.loader as 'vanilla' | 'fabric' | 'forge' | 'neoforge',
        loaderVersion: instance.loaderVersion ?? undefined,
        allocatedRamMb: settings.allocatedRamMb,
        javaPath: settings.javaPath,
        jvmArgs: settings.jvmArgs,
      },
      (progress) => {
        // Send progress to renderer via IPC
        ipcMain.emit('send-to-renderer', null, 'launch-progress', { instanceId: id, ...progress });
      },
      (_line) => { /* stdout/stderr */ },
      (code) => {
        activeProcesses.delete(id);
        // Track playtime (rough estimate in minutes from start)
        ipcMain.emit('send-to-renderer', null, 'launch-close', { instanceId: id, code });
        if (settings.closeOnLaunch) {
          electronApp.quit();
        }
      },
    );
  });

  // ── Mods ──────────────────────────────────────────────────────────────────
  app.get('/api/instances/:id/mods', (req, res) => {
    const id = parseInt(req.params.id);
    res.json(store.get('mods').filter(m => m.instanceId === id));
  });

  app.post('/api/instances/:id/mods', (req, res) => {
    const id = parseInt(req.params.id);
    const { modId, title, version, source, iconUrl } = req.body as Partial<InstalledMod>;
    if (!modId || !title || !version || !source) {
      res.status(400).json({ error: 'modId, title, version, source required' }); return;
    }
    const mod: InstalledMod = {
      id: nextId('mods'),
      instanceId: id,
      modId,
      title,
      version,
      source: source as InstalledMod['source'],
      iconUrl: iconUrl ?? null,
      enabled: true,
      installedAt: new Date().toISOString(),
    };
    store.set('mods', [...store.get('mods'), mod]);
    res.status(201).json(mod);
  });

  app.delete('/api/instances/:id/mods/:modId', (req, res) => {
    const instanceId = parseInt(req.params.id);
    const { modId } = req.params;
    store.set('mods', store.get('mods').filter(m => !(m.instanceId === instanceId && m.modId === modId)));
    res.status(204).send();
  });

  // ── Modrinth search proxy ─────────────────────────────────────────────────
  app.get('/api/mods/search', async (req, res) => {
    const { query = '', version, category, loader, limit = '20', offset = '0' } = req.query as Record<string, string>;
    const facets: string[][] = [['project_type:mod']];
    if (version) facets.push([`versions:${version}`]);
    if (category) facets.push([`categories:${category}`]);
    if (loader) facets.push([`categories:${loader}`]);

    try {
      const params = new URLSearchParams({ query, limit, offset, facets: JSON.stringify(facets) });
      const data = await httpsGet(`https://api.modrinth.com/v2/search?${params}`) as { hits: Record<string, unknown>[]; total_hits: number };
      const hits = (data.hits || []).map(h => ({
        id: h.project_id, slug: h.slug, title: h.title, description: h.description,
        downloads: h.downloads, followers: h.follows, categories: h.categories,
        iconUrl: h.icon_url ?? null, source: 'modrinth', loaders: h.loaders ?? [], versions: h.versions ?? [],
      }));
      res.json({ hits, totalHits: data.total_hits, limit: parseInt(limit), offset: parseInt(offset) });
    } catch {
      res.json({ hits: [], totalHits: 0, limit: parseInt(limit), offset: parseInt(offset) });
    }
  });

  app.get('/api/mods/featured', async (_req, res) => {
    const popular = ['fabric-api', 'sodium', 'lithium', 'iris', 'ferrite-core', 'entityculling', 'dynamic-fps', 'lazydfu', 'indium', 'optifabric'];
    try {
      const results = await Promise.allSettled(popular.map(slug =>
        httpsGet(`https://api.modrinth.com/v2/project/${slug}`)
      ));
      const mods = results
        .filter(r => r.status === 'fulfilled')
        .map(r => {
          const h = (r as PromiseFulfilledResult<Record<string, unknown>>).value;
          return { id: h.id, slug: h.slug, title: h.title, description: h.description, downloads: h.downloads, followers: h.followers, categories: h.categories, iconUrl: h.icon_url ?? null, source: 'modrinth', loaders: h.loaders ?? [], versions: h.game_versions ?? [] };
        });
      res.json(mods);
    } catch { res.json([]); }
  });

  // ── Versions ──────────────────────────────────────────────────────────────
  app.get('/api/versions', (_req, res) => {
    const settings = store.get('settings');
    const versions = [
      { id: '1.26.2', type: 'release', releaseDate: '2026-06-10', supported: true, loaders: ['vanilla', 'fabric', 'neoforge'] },
      { id: '1.26.1', type: 'release', releaseDate: '2026-05-01', supported: true, loaders: ['vanilla', 'fabric', 'neoforge'] },
      { id: '1.21.4', type: 'release', releaseDate: '2024-12-03', supported: true, loaders: ['vanilla', 'fabric', 'forge', 'neoforge'] },
      { id: '1.21.1', type: 'release', releaseDate: '2024-08-08', supported: true, loaders: ['vanilla', 'fabric', 'forge', 'neoforge'] },
      { id: '1.21', type: 'release', releaseDate: '2024-06-13', supported: true, loaders: ['vanilla', 'fabric', 'forge', 'neoforge'] },
      { id: '1.20.4', type: 'release', releaseDate: '2023-12-07', supported: true, loaders: ['vanilla', 'fabric', 'forge', 'neoforge'] },
      { id: '1.20.1', type: 'release', releaseDate: '2023-06-12', supported: true, loaders: ['vanilla', 'fabric', 'forge', 'neoforge'] },
      { id: '1.19.4', type: 'release', releaseDate: '2023-03-14', supported: true, loaders: ['vanilla', 'fabric', 'forge'] },
      { id: '1.19.2', type: 'release', releaseDate: '2022-08-05', supported: true, loaders: ['vanilla', 'fabric', 'forge'] },
      { id: '1.18.2', type: 'release', releaseDate: '2022-02-28', supported: true, loaders: ['vanilla', 'fabric', 'forge'] },
      { id: '1.17.1', type: 'release', releaseDate: '2021-07-06', supported: true, loaders: ['vanilla', 'fabric', 'forge'] },
      { id: '1.16.5', type: 'release', releaseDate: '2021-01-15', supported: true, loaders: ['vanilla', 'fabric', 'forge'] },
      { id: '1.12.2', type: 'release', releaseDate: '2017-09-18', supported: true, loaders: ['vanilla', 'forge'] },
      { id: '1.8.9', type: 'release', releaseDate: '2015-12-09', supported: true, loaders: ['vanilla', 'forge'] },
      ...(settings.showSnapshots ? [
        { id: '26w24a', type: 'snapshot', releaseDate: '2026-06-12', supported: true, loaders: ['vanilla'] },
      ] : []),
    ];
    res.json(versions);
  });

  // ── Settings ──────────────────────────────────────────────────────────────
  app.get('/api/settings', (_req, res) => {
    res.json(store.get('settings'));
  });

  app.put('/api/settings', (req, res) => {
    const current = store.get('settings');
    const updated = { ...current, ...req.body } as Settings;
    store.set('settings', updated);
    res.json(updated);
  });

  // ── Stats ─────────────────────────────────────────────────────────────────
  app.get('/api/stats', (_req, res) => {
    const accounts = store.get('accounts');
    const instances = store.get('instances');
    const mods = store.get('mods');
    const activeAccount = accounts.find(a => a.isActive) ?? null;
    const recentInstances = [...instances]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 3)
      .map(i => ({ ...i, modCount: mods.filter(m => m.instanceId === i.id).length }));

    res.json({
      totalAccounts: accounts.length,
      totalInstances: instances.length,
      totalMods: mods.length,
      activeAccount,
      recentInstances,
    });
  });

  // ── News ──────────────────────────────────────────────────────────────────
  app.get('/api/news', (_req, res) => {
    res.json(NEWS);
  });

  // ── Java check ────────────────────────────────────────────────────────────
  app.get('/api/system/java', (_req, res) => {
    res.json(checkJava());
  });

  // SPA fallback — serve index.html for all non-API routes
  app.get('*', (_req, res) => {
    res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
  });

  // Start on a random available port
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address() as { port: number };
      resolve(addr.port);
    });
  });
}
