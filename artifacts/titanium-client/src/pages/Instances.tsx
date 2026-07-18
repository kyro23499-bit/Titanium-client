import React, { useState } from 'react';
import { useListInstances, useCreateInstance, useDeleteInstance, useListVersions, getListInstancesQueryKey } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Trash2, Play, Settings2, Database, Box, Loader2, X } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useToast } from '@/hooks/use-toast';

const createInstanceSchema = z.object({
  name: z.string().min(1, 'Name is required').max(50),
  mcVersion: z.string().min(1, 'Version is required'),
  loader: z.enum(['vanilla', 'fabric', 'forge', 'neoforge']),
});

export default function Instances() {
  const [search, setSearch] = useState('');
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const { data: instances = [], isLoading } = useListInstances({ query: { queryKey: getListInstancesQueryKey() } });
  const { data: versions = [] } = useListVersions({ query: { queryKey: ['versions'] } });
  
  const deleteMutation = useDeleteInstance({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListInstancesQueryKey() });
        toast({ title: 'Instance deleted' });
      }
    }
  });

  const createMutation = useCreateInstance({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListInstancesQueryKey() });
        setIsCreateOpen(false);
        toast({ title: 'Instance created successfully' });
      }
    }
  });

  const form = useForm<z.infer<typeof createInstanceSchema>>({
    resolver: zodResolver(createInstanceSchema),
    defaultValues: {
      name: '',
      mcVersion: '',
      loader: 'vanilla'
    }
  });

  const filteredInstances = instances.filter(i => i.name.toLowerCase().includes(search.toLowerCase()));

  const releaseVersions = versions.filter(v => v.type === 'release').slice(0, 50);

  return (
    <div className="p-8 max-w-7xl mx-auto animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white mb-2">Instances</h1>
          <p className="text-muted-foreground">Manage your game installations and modpacks.</p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search instances..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-card border-border h-10"
            />
          </div>
          
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button className="h-10 px-4 font-medium shadow-primary/20 shadow-lg">
                <Plus className="h-4 w-4 mr-2" /> New Instance
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] bg-card border-border">
              <DialogHeader>
                <DialogTitle className="text-xl font-bold">Create Instance</DialogTitle>
              </DialogHeader>
              
              <Form {...form}>
                <form onSubmit={form.handleSubmit((v) => createMutation.mutate({ data: v }))} className="space-y-4 pt-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Instance Name</FormLabel>
                        <FormControl>
                          <Input placeholder="My Awesome Pack" {...field} className="bg-background" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="mcVersion"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Version</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger className="bg-background">
                                <SelectValue placeholder="Select version" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent className="max-h-[300px]">
                              {releaseVersions.map(v => (
                                <SelectItem key={v.id} value={v.id}>{v.id}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="loader"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Mod Loader</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger className="bg-background capitalize">
                                <SelectValue placeholder="Select loader" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="vanilla">Vanilla</SelectItem>
                              <SelectItem value="fabric">Fabric</SelectItem>
                              <SelectItem value="forge">Forge</SelectItem>
                              <SelectItem value="neoforge">NeoForge</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <DialogFooter className="pt-4">
                    <Button variant="outline" type="button" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
                    <Button type="submit" disabled={createMutation.isPending}>
                      {createMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                      Create
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-[200px] rounded-xl bg-card animate-pulse border border-border" />
          ))}
        </div>
      ) : filteredInstances.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center border border-border border-dashed rounded-xl bg-card/30">
          <Database className="w-12 h-12 text-muted-foreground mb-4" />
          <h3 className="text-xl font-bold text-white mb-2">No Instances Found</h3>
          <p className="text-muted-foreground max-w-md mb-6">
            {search ? 'Try adjusting your search query.' : 'Create your first Minecraft instance to start playing.'}
          </p>
          {!search && (
            <Button onClick={() => setIsCreateOpen(true)}>
              <Plus className="w-4 h-4 mr-2" /> Create Instance
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredInstances.map((instance) => (
            <div 
              key={instance.id} 
              className="group flex flex-col bg-card border border-border rounded-xl overflow-hidden hover:border-primary/50 transition-colors shadow-sm"
            >
              {/* Header/Cover area */}
              <div className="h-24 bg-gradient-to-br from-secondary to-background relative flex items-end p-4 border-b border-border/50">
                <div className="absolute top-3 right-3 flex gap-2">
                  <div className="px-2 py-0.5 rounded text-xs font-semibold bg-background/80 backdrop-blur text-white border border-border flex items-center">
                    <Box className="w-3 h-3 mr-1.5 opacity-70" />
                    {instance.mcVersion}
                  </div>
                </div>
                <div className="w-12 h-12 rounded-lg bg-background border border-border shadow-md flex items-center justify-center -mb-8 z-10 text-primary font-bold text-xl uppercase overflow-hidden">
                  {instance.icon ? <img src={instance.icon} alt="" className="w-full h-full object-cover" /> : instance.name.charAt(0)}
                </div>
              </div>
              
              {/* Content */}
              <div className="pt-10 px-5 pb-5 flex-1 flex flex-col">
                <div className="flex justify-between items-start mb-1">
                  <h3 className="font-bold text-lg text-white truncate pr-4">{instance.name}</h3>
                </div>
                
                <div className="flex flex-wrap gap-2 mb-4">
                  <span className="text-xs font-medium text-muted-foreground capitalize border border-border rounded px-2 py-0.5 bg-secondary/30">
                    {instance.loader} {instance.loaderVersion}
                  </span>
                  <span className="text-xs font-medium text-muted-foreground border border-border rounded px-2 py-0.5 bg-secondary/30">
                    {instance.modCount} Mods
                  </span>
                </div>
                
                <div className="mt-auto pt-4 flex items-center justify-between">
                  <div className="text-xs text-muted-foreground">
                    {instance.lastPlayed ? `Played ${formatDistanceToNow(new Date(instance.lastPlayed))} ago` : 'Never played'}
                  </div>
                  
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-white hover:bg-secondary">
                      <Settings2 className="w-4 h-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      onClick={() => {
                        if (confirm(`Delete instance "${instance.name}"?`)) {
                          deleteMutation.mutate({ id: instance.id });
                        }
                      }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                    <Button size="sm" className="h-8 px-4 font-bold shadow-primary/20 shadow-sm">
                      <Play className="w-3 h-3 mr-1.5 fill-current" /> Play
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}