import React, { useEffect } from 'react';
import { useGetSettings, useUpdateSettings, getGetSettingsQueryKey } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Settings2, Save, MemoryStick, Terminal, FolderOpen, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';

const settingsSchema = z.object({
  allocatedRamMb: z.number().min(512).max(32768),
  javaPath: z.string().min(1),
  launcherTheme: z.enum(['dark', 'darker', 'amoled']),
  closeOnLaunch: z.boolean(),
  showSnapshots: z.boolean(),
  jvmArgs: z.string().optional(),
  gameDir: z.string().optional()
});

export default function Settings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: settings, isLoading } = useGetSettings({ query: { queryKey: getGetSettingsQueryKey() } });
  
  const updateMutation = useUpdateSettings({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
        toast({ title: 'Settings saved' });
      }
    }
  });

  const form = useForm<z.infer<typeof settingsSchema>>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      allocatedRamMb: 4096,
      javaPath: 'java',
      launcherTheme: 'dark',
      closeOnLaunch: true,
      showSnapshots: false,
      jvmArgs: '-XX:+UseG1GC',
      gameDir: '.minecraft'
    }
  });

  // Reset form when settings load
  useEffect(() => {
    if (settings) {
      form.reset(settings);
    }
  }, [settings, form]);

  if (isLoading) {
    return <div className="p-8 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="p-8 max-w-4xl mx-auto animate-in fade-in duration-500 pb-24">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-white mb-2">Settings</h1>
        <p className="text-muted-foreground">Configure launcher behavior and game arguments.</p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit((v) => updateMutation.mutate({ data: v }))} className="space-y-8">
          
          {/* Game Settings */}
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-border bg-secondary/30 flex items-center gap-2">
              <MemoryStick className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-semibold text-white">Performance</h2>
            </div>
            
            <div className="p-6 space-y-6">
              <FormField
                control={form.control}
                name="allocatedRamMb"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex justify-between items-center mb-4">
                      <FormLabel className="text-base">Allocated Memory</FormLabel>
                      <span className="font-mono text-primary font-bold bg-primary/10 px-3 py-1 rounded-md border border-primary/20">
                        {field.value >= 1024 ? `${(field.value / 1024).toFixed(1)} GB` : `${field.value} MB`}
                      </span>
                    </div>
                    <FormControl>
                      <Slider
                        min={512}
                        max={16384}
                        step={512}
                        value={[field.value]}
                        onValueChange={(vals) => field.onChange(vals[0])}
                        className="py-4"
                      />
                    </FormControl>
                    <div className="flex justify-between text-xs text-muted-foreground mt-2 font-mono">
                      <span>512 MB</span>
                      <span>8 GB</span>
                      <span>16 GB</span>
                    </div>
                  </FormItem>
                )}
              />
            </div>
          </div>

          {/* Java & Launch */}
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-border bg-secondary/30 flex items-center gap-2">
              <Terminal className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-semibold text-white">Java & Launch Variables</h2>
            </div>
            
            <div className="p-6 space-y-6">
              <FormField
                control={form.control}
                name="javaPath"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Java Executable Path</FormLabel>
                    <FormControl>
                      <div className="flex gap-2">
                        <Input {...field} className="font-mono text-sm bg-background" />
                        <Button type="button" variant="secondary">Browse</Button>
                      </div>
                    </FormControl>
                    <FormDescription>Leave as "java" to use system default</FormDescription>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="jvmArgs"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>JVM Arguments</FormLabel>
                    <FormControl>
                      <Input {...field} className="font-mono text-sm bg-background" placeholder="-XX:+UseG1GC" />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
          </div>

          {/* Launcher Behavior */}
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-border bg-secondary/30 flex items-center gap-2">
              <Settings2 className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-semibold text-white">Launcher Behavior</h2>
            </div>
            
            <div className="p-6 space-y-6">
              <FormField
                control={form.control}
                name="launcherTheme"
                render={({ field }) => (
                  <FormItem className="grid grid-cols-2 items-center justify-between">
                    <div>
                      <FormLabel>Theme</FormLabel>
                      <FormDescription>Select the overall app theme</FormDescription>
                    </div>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="bg-background">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="dark">Standard Dark</SelectItem>
                        <SelectItem value="darker">Midnight</SelectItem>
                        <SelectItem value="amoled">OLED Black</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="closeOnLaunch"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border border-border bg-background p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Close launcher on game start</FormLabel>
                      <FormDescription>Free up resources while playing</FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="showSnapshots"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border border-border bg-background p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Show Snapshots</FormLabel>
                      <FormDescription>Allow creating instances with development versions</FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
          </div>

          <div className="fixed bottom-0 left-64 right-0 p-4 bg-background/80 backdrop-blur-md border-t border-border z-10 flex justify-end">
            <div className="max-w-4xl w-full mx-auto flex justify-end">
              <Button 
                type="submit" 
                size="lg" 
                disabled={!form.formState.isDirty || updateMutation.isPending}
                className="px-8 shadow-primary/20 shadow-lg font-bold"
              >
                {updateMutation.isPending ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Save className="w-5 h-5 mr-2" />}
                Save Settings
              </Button>
            </div>
          </div>

        </form>
      </Form>
    </div>
  );
}