import { useQuery } from '@tanstack/react-query';
import { Download, Monitor, Apple, Terminal, CheckCircle, XCircle, Github, ExternalLink } from 'lucide-react';

interface Build {
  platform: 'linux' | 'windows' | 'macos';
  filename: string;
  available: boolean;
  size: number | null;
  url: string | null;
}

function formatBytes(bytes: number) {
  return (bytes / 1024 / 1024).toFixed(0) + ' MB';
}

const PLATFORM_META: Record<string, { icon: React.ElementType; label: string; ext: string; note: string }> = {
  windows: { icon: Monitor, label: 'Windows', ext: '.exe installer', note: 'Windows 10 / 11 · x64' },
  linux:   { icon: Terminal, label: 'Linux',   ext: '.AppImage',      note: 'Any modern distro · x64' },
  macos:   { icon: Apple,    label: 'macOS',   ext: '.dmg',           note: 'macOS 12+ · x64 & ARM' },
};

export default function DownloadPage() {
  const { data, isLoading } = useQuery<{ builds: Build[] }>({
    queryKey: ['download-builds'],
    queryFn: async () => {
      const res = await fetch('/api/download');
      return res.json();
    },
  });

  const apiBase = window.location.origin;

  return (
    <div className="p-8 max-w-3xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3 mb-2">
          <Download className="h-7 w-7 text-primary" />
          <h1 className="text-2xl font-bold tracking-tight">Download Titanium Client</h1>
        </div>
        <p className="text-muted-foreground">
          Desktop launcher for Minecraft Java Edition. Local accounts, real game launching, Modrinth mod browser.
        </p>
      </div>

      {/* Requirement callout */}
      <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 text-sm">
        <p className="font-semibold text-primary mb-1">Prerequisite — Java 17+</p>
        <p className="text-muted-foreground">
          Titanium Client downloads Minecraft automatically but requires Java to run it.{' '}
          <a href="https://adoptium.net" target="_blank" rel="noopener noreferrer"
             className="text-primary hover:underline inline-flex items-center gap-1">
            Download Java from Adoptium <ExternalLink className="h-3 w-3" />
          </a>
        </p>
      </div>

      {/* Build cards */}
      <div className="space-y-3">
        {isLoading
          ? [1, 2, 3].map(i => (
              <div key={i} className="h-24 rounded-lg bg-secondary/50 animate-pulse" />
            ))
          : data?.builds.map(build => {
              const meta = PLATFORM_META[build.platform];
              const Icon = meta.icon;
              const downloadUrl = build.available && build.url ? `${apiBase}${build.url}` : null;

              return (
                <div key={build.platform}
                     className="flex items-center justify-between bg-secondary/40 border border-border rounded-lg px-5 py-4 gap-4">
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{meta.label}</span>
                        <span className="text-xs text-muted-foreground">{meta.ext}</span>
                        {build.available
                          ? <CheckCircle className="h-3.5 w-3.5 text-green-500" />
                          : <XCircle className="h-3.5 w-3.5 text-muted-foreground" />}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {meta.note}
                        {build.size ? ` · ${formatBytes(build.size)}` : ''}
                      </p>
                    </div>
                  </div>

                  {downloadUrl ? (
                    <a href={downloadUrl} download={build.filename}
                       className="shrink-0 inline-flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-medium px-4 py-2 rounded-md transition-colors">
                      <Download className="h-4 w-4" />
                      Download
                    </a>
                  ) : (
                    <span className="shrink-0 text-xs text-muted-foreground bg-secondary border border-border px-4 py-2 rounded-md">
                      {build.platform === 'linux' ? 'Not built yet' : 'Build via GitHub Actions'}
                    </span>
                  )}
                </div>
              );
            })}
      </div>

      {/* Direct link box */}
      {data?.builds.find(b => b.platform === 'linux' && b.available) && (
        <div className="bg-secondary/40 border border-border rounded-lg p-4 space-y-2">
          <p className="text-sm font-semibold">Direct download link (Linux)</p>
          <div className="flex items-center gap-2">
            <code className="flex-1 bg-background border border-border rounded px-3 py-1.5 text-xs text-primary truncate">
              {apiBase}/api/download/linux
            </code>
            <button
              onClick={() => navigator.clipboard.writeText(`${apiBase}/api/download/linux`)}
              className="text-xs text-muted-foreground hover:text-foreground border border-border px-3 py-1.5 rounded transition-colors shrink-0">
              Copy
            </button>
          </div>
        </div>
      )}

      {/* GitHub Actions section */}
      <div className="border border-border rounded-lg p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Github className="h-5 w-5" />
          <span className="font-semibold">Build Windows &amp; macOS via GitHub Actions</span>
        </div>
        <p className="text-sm text-muted-foreground">
          A workflow file is already set up at <code className="text-primary">.github/workflows/build-desktop.yml</code>.
          Push this project to GitHub and every commit to <code className="text-primary">main</code> automatically
          builds installers for all three platforms and creates a GitHub Release you can share with players.
        </p>
        <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
          <li>Push this project to a GitHub repo</li>
          <li>Go to <strong className="text-foreground">Actions</strong> tab → run <em>Build Desktop Installers</em></li>
          <li>Download the <code className="text-primary">.exe</code> from the Release page and share it</li>
        </ol>
      </div>

      {/* Linux usage note */}
      <div className="text-xs text-muted-foreground space-y-1">
        <p className="font-semibold text-foreground">Running the Linux AppImage</p>
        <pre className="bg-secondary border border-border rounded p-3 text-xs leading-relaxed">
{`chmod +x TitaniumClient-1.0.0.AppImage
./TitaniumClient-1.0.0.AppImage`}
        </pre>
      </div>
    </div>
  );
}
