import React, { useState } from 'react';
import { useSearchMods, useGetFeaturedMods, useListInstances, getListInstancesQueryKey } from '@workspace/api-client-react';
import { Search, Download, Filter, Star, Plus, Loader2, Info } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { formatDistanceToNow } from 'date-fns';

export default function Mods() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [version, setVersion] = useState<string>('all');
  const [loader, setLoader] = useState<string>('all');

  // Debounce search
  React.useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 500);
    return () => clearTimeout(timer);
  }, [search]);

  const { data: featuredMods, isLoading: loadingFeatured } = useGetFeaturedMods({
    query: { 
      queryKey: ['featured-mods'],
      enabled: !debouncedSearch && version === 'all' && loader === 'all'
    }
  });

  const { data: searchResults, isLoading: loadingSearch } = useSearchMods(
    { 
      query: debouncedSearch || undefined,
      version: version !== 'all' ? version : undefined,
      loader: loader !== 'all' ? loader : undefined,
      limit: 20
    },
    { 
      query: { 
        queryKey: ['search-mods', debouncedSearch, version, loader],
        enabled: !!(debouncedSearch || version !== 'all' || loader !== 'all')
      }
    }
  );

  const displayMods = searchResults?.hits || featuredMods || [];
  const isSearching = !!(debouncedSearch || version !== 'all' || loader !== 'all');
  const isLoading = isSearching ? loadingSearch : loadingFeatured;

  return (
    <div className="p-8 max-w-7xl mx-auto animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white mb-2">Mod Library</h1>
          <p className="text-muted-foreground">Discover and install mods from Modrinth.</p>
        </div>
        
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search mods..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-card border-border h-10"
            />
          </div>
          
          <Select value={version} onValueChange={setVersion}>
            <SelectTrigger className="w-[140px] bg-card">
              <SelectValue placeholder="Version" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Any Version</SelectItem>
              <SelectItem value="1.20.4">1.20.4</SelectItem>
              <SelectItem value="1.20.2">1.20.2</SelectItem>
              <SelectItem value="1.20.1">1.20.1</SelectItem>
              <SelectItem value="1.19.4">1.19.4</SelectItem>
              <SelectItem value="1.19.2">1.19.2</SelectItem>
              <SelectItem value="1.18.2">1.18.2</SelectItem>
              <SelectItem value="1.16.5">1.16.5</SelectItem>
              <SelectItem value="1.8.9">1.8.9</SelectItem>
            </SelectContent>
          </Select>

          <Select value={loader} onValueChange={setLoader}>
            <SelectTrigger className="w-[140px] bg-card">
              <SelectValue placeholder="Loader" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Any Loader</SelectItem>
              <SelectItem value="fabric">Fabric</SelectItem>
              <SelectItem value="forge">Forge</SelectItem>
              <SelectItem value="neoforge">NeoForge</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {!isSearching && (
        <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
          <Star className="w-5 h-5 text-primary" /> Featured Mods
        </h2>
      )}

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      ) : displayMods.length === 0 ? (
        <div className="text-center py-20 border border-border rounded-xl bg-card/30">
          <Filter className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
          <h3 className="text-lg font-bold text-white mb-2">No mods found</h3>
          <p className="text-muted-foreground">Try adjusting your search or filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {displayMods.map((mod) => (
            <div key={mod.id} className="flex flex-col bg-card border border-border rounded-xl p-4 hover:border-primary/40 transition-colors">
              <div className="flex items-start gap-4 mb-3">
                <div className="w-12 h-12 rounded-lg bg-secondary shrink-0 overflow-hidden flex items-center justify-center border border-border/50">
                  {mod.iconUrl ? (
                    <img src={mod.iconUrl} alt={mod.title} className="w-full h-full object-cover" />
                  ) : (
                    <span className="font-bold text-muted-foreground text-lg">{mod.title.charAt(0)}</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-white truncate" title={mod.title}>{mod.title}</h3>
                  <div className="flex items-center text-xs text-muted-foreground gap-3 mt-1">
                    <span className="flex items-center gap-1">
                      <Download className="w-3 h-3" />
                      {new Intl.NumberFormat('en-US', { notation: "compact", compactDisplay: "short" }).format(mod.downloads)}
                    </span>
                  </div>
                </div>
              </div>
              
              <p className="text-sm text-muted-foreground line-clamp-2 mb-4 flex-1">
                {mod.description}
              </p>
              
              <div className="flex items-center justify-between mt-auto">
                <div className="flex gap-1 overflow-hidden pr-2">
                  {mod.categories.slice(0, 2).map(cat => (
                    <Badge key={cat} variant="secondary" className="text-[10px] px-1.5 py-0 rounded-sm font-normal truncate">
                      {cat}
                    </Badge>
                  ))}
                  {mod.categories.length > 2 && (
                    <Badge variant="secondary" className="text-[10px] px-1 py-0 rounded-sm font-normal">
                      +{mod.categories.length - 2}
                    </Badge>
                  )}
                </div>
                
                <InstallModButton mod={mod} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function InstallModButton({ mod }: { mod: any }) {
  const { data: instances = [] } = useListInstances({ query: { queryKey: getListInstancesQueryKey() } });
  
  // Basic filtering for compatible instances
  // In a real app we'd do deeper version/loader matching
  const compatibleInstances = instances;

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="sm" className="h-7 px-3 text-xs bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground border border-primary/20">
          <Plus className="w-3 h-3 mr-1" /> Add
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[400px] bg-card border-border">
        <DialogHeader>
          <DialogTitle>Add to Instance</DialogTitle>
        </DialogHeader>
        <div className="pt-4">
          <div className="flex items-center gap-3 mb-6 p-3 bg-secondary rounded-lg border border-border">
            {mod.iconUrl ? (
              <img src={mod.iconUrl} alt="" className="w-10 h-10 rounded" />
            ) : (
              <div className="w-10 h-10 rounded bg-background flex items-center justify-center">
                <Info className="w-5 h-5 text-muted-foreground" />
              </div>
            )}
            <div>
              <h4 className="font-bold text-sm">{mod.title}</h4>
              <p className="text-xs text-muted-foreground">{mod.loaders?.join(', ')}</p>
            </div>
          </div>
          
          <h4 className="text-sm font-medium mb-2">Select Instance</h4>
          <div className="space-y-2 max-h-[200px] overflow-y-auto pr-2">
            {compatibleInstances.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4 border border-border border-dashed rounded">No instances found</p>
            ) : (
              compatibleInstances.map(instance => (
                <div key={instance.id} className="flex items-center justify-between p-2 rounded border border-border bg-background hover:border-primary/50 transition-colors cursor-pointer group">
                  <div>
                    <div className="font-medium text-sm text-white">{instance.name}</div>
                    <div className="text-xs text-muted-foreground">{instance.mcVersion} • {instance.loader}</div>
                  </div>
                  <Button size="sm" variant="ghost" className="h-7 px-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    Install
                  </Button>
                </div>
              ))
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
