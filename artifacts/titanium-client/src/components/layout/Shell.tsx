import { Link, useLocation } from 'wouter';
import { 
  Home, 
  Layers, 
  Puzzle, 
  Users, 
  Settings, 
  Rocket,
  Download,
} from 'lucide-react';
import React from 'react';
import { cn } from '@/lib/utils';
import { useGetStats } from '@workspace/api-client-react';

const NAV_ITEMS = [
  { href: '/', label: 'Dashboard', icon: Home },
  { href: '/instances', label: 'Instances', icon: Layers },
  { href: '/mods', label: 'Mod Library', icon: Puzzle },
  { href: '/accounts', label: 'Accounts', icon: Users },
  { href: '/settings', label: 'Settings', icon: Settings },
  { href: '/download', label: 'Download', icon: Download },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  
  const { data: stats } = useGetStats({ query: { queryKey: ['stats'] } });

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden text-foreground selection:bg-primary/30">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border bg-sidebar flex flex-col justify-between shrink-0 shadow-xl z-20">
        <div>
          {/* Logo area */}
          <div className="h-16 flex items-center px-6 border-b border-border/50 bg-background/50">
            <Rocket className="h-6 w-6 text-primary mr-3" />
            <span className="font-bold text-lg tracking-tight uppercase">Titanium</span>
          </div>
          
          {/* Navigation */}
          <nav className="p-4 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = location === item.href || (item.href !== '/' && location.startsWith(item.href));
              
              return (
                <Link key={item.href} href={item.href}>
                  <div
                    className={cn(
                      "flex items-center px-3 py-2.5 rounded-md transition-all duration-200 cursor-pointer group",
                      isActive 
                        ? "bg-primary/10 text-primary font-medium" 
                        : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                    )}
                  >
                    <Icon className={cn("h-5 w-5 mr-3", isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
                    {item.label}
                  </div>
                </Link>
              );
            })}
          </nav>
        </div>
        
        {/* Active Account Status */}
        <div className="p-4 border-t border-border/50 bg-background/30">
          <p className="text-xs text-muted-foreground font-semibold tracking-wider mb-2 uppercase">Active Profile</p>
          {stats?.activeAccount ? (
            <div className="flex items-center space-x-3 bg-secondary p-3 rounded-md border border-border">
              <div className="h-8 w-8 rounded bg-primary/20 flex items-center justify-center shrink-0">
                <Users className="h-4 w-4 text-primary" />
              </div>
              <div className="overflow-hidden">
                <p className="text-sm font-medium truncate">{stats.activeAccount.username}</p>
                <p className="text-xs text-muted-foreground truncate">{stats.activeAccount.type}</p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <div className="text-sm text-muted-foreground bg-secondary/50 p-3 rounded-md border border-border/50 border-dashed text-center">
                No active account
              </div>
              <Link href="/accounts">
                <div className="text-xs text-primary text-center hover:underline cursor-pointer">
                  Select an account
                </div>
              </Link>
            </div>
          )}
        </div>
      </aside>
      
      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 bg-background relative">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/5 via-background to-background pointer-events-none" />
        <div className="flex-1 overflow-auto relative z-10">
          {children}
        </div>
      </main>
    </div>
  );
}
