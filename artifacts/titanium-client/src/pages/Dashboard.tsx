import React from 'react';
import { useGetStats, useListNews } from '@workspace/api-client-react';
import { Play, Activity, Cpu, HardDrive, Gamepad2, ChevronRight, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Link } from 'wouter';
import { format } from 'date-fns';

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetStats({ query: { queryKey: ['stats'] } });
  const { data: news, isLoading: newsLoading } = useListNews({ query: { queryKey: ['news'] } });

  const latestInstance = stats?.recentInstances?.[0];

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
      <header className="flex items-end justify-between">
        <div>
          <h1 className="text-4xl font-bold tracking-tight text-white mb-2">Titanium Control</h1>
          <p className="text-muted-foreground">Welcome back. Systems are online and ready to launch.</p>
        </div>
      </header>

      {/* Hero Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 relative overflow-hidden rounded-xl border border-border bg-card/50 shadow-lg">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-transparent z-0" />
          <div className="p-8 relative z-10 h-full flex flex-col justify-center min-h-[320px]">
            {latestInstance ? (
              <div className="space-y-6">
                <div>
                  <div className="inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 mb-4">
                    Ready to Play
                  </div>
                  <h2 className="text-3xl font-bold text-white mb-2">{latestInstance.name}</h2>
                  <p className="text-muted-foreground flex items-center gap-2">
                    <span className="capitalize">{latestInstance.loader}</span> • {latestInstance.mcVersion}
                    {latestInstance.lastPlayed && (
                      <>
                        <span className="text-border">•</span>
                        <Clock className="w-3 h-3" /> Last played {format(new Date(latestInstance.lastPlayed), 'MMM d, yyyy')}
                      </>
                    )}
                  </p>
                </div>
                
                <div className="flex gap-4">
                  <Button size="lg" className="h-14 px-8 text-lg font-bold group">
                    <Play className="mr-2 h-5 w-5 fill-current group-hover:translate-x-1 transition-transform" />
                    Launch System
                  </Button>
                  <Link href="/instances" className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-secondary/50 hover:bg-secondary h-14 px-6">
                    All Instances
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <div>
                  <h2 className="text-3xl font-bold text-white mb-2">No Instances Found</h2>
                  <p className="text-muted-foreground">Create your first game instance to begin playing.</p>
                </div>
                <Link href="/instances" className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-14 px-8 text-lg font-bold">
                  <Play className="mr-2 h-5 w-5" />
                  Create Instance
                </Link>
              </div>
            )}
          </div>
          
          {/* Abstract decor */}
          <div className="absolute -right-20 -bottom-20 w-64 h-64 bg-primary/20 blur-[100px] rounded-full pointer-events-none" />
        </div>

        {/* Stats Grid */}
        <div className="grid grid-rows-3 gap-4">
          <StatCard 
            title="Total Instances" 
            value={stats?.totalInstances || 0} 
            icon={HardDrive} 
            loading={statsLoading} 
          />
          <StatCard 
            title="Installed Mods" 
            value={stats?.totalMods || 0} 
            icon={Cpu} 
            loading={statsLoading} 
          />
          <StatCard 
            title="Active Accounts" 
            value={stats?.totalAccounts || 0} 
            icon={Activity} 
            loading={statsLoading} 
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-4">
        {/* Recent Instances List */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-semibold flex items-center gap-2">
              <Gamepad2 className="w-5 h-5 text-primary" />
              Recent Activity
            </h3>
            <Link href="/instances" className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-9 px-3 text-muted-foreground hover:text-white">
              View All <ChevronRight className="w-4 h-4 ml-1" />
            </Link>
          </div>
          
          <div className="space-y-3">
            {!statsLoading && stats?.recentInstances?.slice(1, 4).map((instance) => (
              <div key={instance.id} className="group flex items-center justify-between p-4 rounded-lg border border-border bg-card hover:bg-secondary/50 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded bg-secondary flex items-center justify-center border border-border">
                    <HardDrive className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <div>
                    <h4 className="font-medium text-white group-hover:text-primary transition-colors">{instance.name}</h4>
                    <p className="text-xs text-muted-foreground">{instance.mcVersion} • {instance.modCount} mods</p>
                  </div>
                </div>
                <Button size="icon" variant="ghost" className="opacity-0 group-hover:opacity-100 transition-opacity">
                  <Play className="w-4 h-4" />
                </Button>
              </div>
            ))}
            
            {(!stats?.recentInstances || stats.recentInstances.length <= 1) && (
              <div className="p-8 text-center rounded-lg border border-border border-dashed text-muted-foreground bg-card/30">
                Play more instances to see them here.
              </div>
            )}
          </div>
        </div>

        {/* News Feed */}
        <div>
          <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
            Titanium Network
          </h3>
          <div className="space-y-4">
            {newsLoading ? (
              Array(3).fill(0).map((_, i) => (
                <div key={i} className="h-24 rounded-lg bg-card animate-pulse border border-border" />
              ))
            ) : news?.slice(0, 3).map((item) => (
              <a 
                key={item.id} 
                href={item.url || '#'} 
                target="_blank" 
                rel="noreferrer"
                className="block p-4 rounded-lg border border-border bg-card hover:border-primary/50 transition-colors group"
              >
                <div className="flex justify-between items-start mb-2">
                  <span className="text-xs font-semibold text-primary uppercase tracking-wider">{item.category}</span>
                  <span className="text-xs text-muted-foreground">{format(new Date(item.date), 'MMM d')}</span>
                </div>
                <h4 className="font-medium text-white mb-1 group-hover:text-primary transition-colors">{item.title}</h4>
                <p className="text-sm text-muted-foreground line-clamp-2">{item.summary}</p>
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, loading }: { title: string; value: number | string; icon: React.ElementType; loading: boolean }) {
  return (
    <div className="p-6 rounded-xl border border-border bg-card flex items-center justify-between shadow-sm relative overflow-hidden group">
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-primary/5 to-transparent -translate-x-full group-hover:translate-x-full duration-1000 transition-transform" />
      <div>
        <p className="text-sm font-medium text-muted-foreground mb-1">{title}</p>
        <div className="text-3xl font-bold text-white">
          {loading ? <div className="h-8 w-16 bg-secondary animate-pulse rounded" /> : value}
        </div>
      </div>
      <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center border border-border">
        <Icon className="w-6 h-6 text-primary" />
      </div>
    </div>
  );
}
