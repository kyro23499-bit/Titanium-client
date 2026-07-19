# Titanium Client — Desktop Launcher

A real Minecraft launcher that downloads and runs Minecraft Java Edition.
Local/offline accounts, mod management from Modrinth, instances for every version from 1.8.9 to 1.26.2.

## Prerequisites

- **Node.js 20+** and **pnpm** installed
- **Java 17+** installed (required to actually run Minecraft)
  - Download: https://adoptium.net/

## Build & Run

From the **monorepo root**:

```bash
# Install dependencies
pnpm install

# Build the launcher for your platform
pnpm --filter @workspace/electron-launcher run build

# Installers are in apps/electron-launcher/release/
```

### Platform-specific builds

```bash
# Windows (.exe installer + portable)
pnpm --filter @workspace/electron-launcher run build:win

# macOS (.dmg)
pnpm --filter @workspace/electron-launcher run build:mac

# Linux (AppImage + .deb)
pnpm --filter @workspace/electron-launcher run build:linux
```

## Game Launching

When a player clicks **Launch**:
1. Titanium Client downloads Minecraft game files automatically (~200–400 MB first time)
2. Game files are stored in your system's app data folder:
   - Windows: `%APPDATA%\Titanium Client\minecraft`
   - macOS: `~/Library/Application Support/Titanium Client/minecraft`
   - Linux: `~/.config/Titanium Client/minecraft`
3. Minecraft launches with the configured RAM and JVM settings
4. All accounts are offline/local — no Microsoft account needed

## Mod Loaders

- **Vanilla** — works out of the box, no extra steps
- **Fabric** — auto-downloaded when launching a Fabric instance (via minecraft-launcher-core)
- **Forge / NeoForge** — requires manual installer run for first use:
  1. Download the installer from https://files.minecraftforge.net or https://neoforged.net
  2. Run the installer once: `java -jar forge-installer.jar --installClient`
  3. The instance will then launch correctly

## Distributing to Players

After running `build:win`, share the `.exe` installer from `apps/electron-launcher/release/`.
Players install it like any normal Windows app. No additional setup required (except Java).
