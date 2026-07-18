import React, { useState } from 'react';
import { useListAccounts, useCreateAccount, useDeleteAccount, useActivateAccount, getListAccountsQueryKey } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Users, Plus, Check, Trash2, Power, UserCircle, Globe, WifiOff } from 'lucide-react';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const accountSchema = z.object({
  username: z.string().min(3).max(16).regex(/^[a-zA-Z0-9_]+$/, 'Only letters, numbers, and underscores'),
  type: z.enum(['local', 'offline']),
  skinColor: z.string().optional()
});

export default function Accounts() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isAdding, setIsAdding] = useState(false);

  const { data: accounts = [], isLoading } = useListAccounts({ query: { queryKey: getListAccountsQueryKey() } });

  const createMutation = useCreateAccount({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAccountsQueryKey() });
        queryClient.invalidateQueries({ queryKey: ['stats'] });
        setIsAdding(false);
        form.reset();
        toast({ title: 'Account added successfully' });
      }
    }
  });

  const deleteMutation = useDeleteAccount({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAccountsQueryKey() });
        queryClient.invalidateQueries({ queryKey: ['stats'] });
      }
    }
  });

  const activateMutation = useActivateAccount({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAccountsQueryKey() });
        queryClient.invalidateQueries({ queryKey: ['stats'] });
      }
    }
  });

  const form = useForm<z.infer<typeof accountSchema>>({
    resolver: zodResolver(accountSchema),
    defaultValues: {
      username: '',
      type: 'local'
    }
  });

  // Random color for placeholder avatars based on username
  const getColorForUsername = (username: string) => {
    let hash = 0;
    for (let i = 0; i < username.length; i++) {
      hash = username.charCodeAt(i) + ((hash << 5) - hash);
    }
    return `hsl(${hash % 360}, 70%, 50%)`;
  };

  return (
    <div className="p-8 max-w-5xl mx-auto animate-in fade-in duration-500">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white mb-2">Accounts</h1>
          <p className="text-muted-foreground">Manage your player identities.</p>
        </div>
        
        {!isAdding && (
          <Button onClick={() => setIsAdding(true)} className="shadow-primary/20 shadow-lg">
            <Plus className="w-4 h-4 mr-2" /> Add Account
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          {isLoading ? (
            Array(3).fill(0).map((_, i) => (
              <div key={i} className="h-20 rounded-xl bg-card animate-pulse border border-border" />
            ))
          ) : accounts.length === 0 ? (
            <div className="p-8 text-center border border-border border-dashed rounded-xl bg-card/30">
              <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-bold text-white mb-1">No accounts</h3>
              <p className="text-muted-foreground">Add an account to play.</p>
            </div>
          ) : (
            accounts.map((account) => (
              <div 
                key={account.id} 
                className={cn(
                  "flex items-center justify-between p-4 rounded-xl border transition-all duration-200",
                  account.isActive 
                    ? "bg-primary/5 border-primary shadow-[0_0_15px_rgba(var(--primary),0.1)]" 
                    : "bg-card border-border hover:border-primary/30"
                )}
              >
                <div className="flex items-center gap-4">
                  <div 
                    className="w-12 h-12 rounded-lg flex items-center justify-center shadow-sm"
                    style={{ backgroundColor: account.skinColor || getColorForUsername(account.username) }}
                  >
                    <UserCircle className="w-8 h-8 text-white/80" />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-white flex items-center gap-2">
                      {account.username}
                      {account.isActive && (
                        <span className="bg-primary text-primary-foreground text-[10px] font-bold uppercase px-2 py-0.5 rounded-full tracking-wider">Active</span>
                      )}
                    </h3>
                    <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
                      {account.type === 'local' ? <Globe className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                      <span className="capitalize">{account.type} Account</span>
                      <span className="text-border mx-1">•</span>
                      Added {format(new Date(account.createdAt), 'MMM d, yyyy')}
                    </p>
                  </div>
                </div>
                
                <div className="flex gap-2">
                  {!account.isActive && (
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => activateMutation.mutate({ id: account.id })}
                      disabled={activateMutation.isPending}
                      className="hover:bg-primary hover:text-primary-foreground hover:border-primary"
                    >
                      <Power className="w-4 h-4 mr-2" /> Make Active
                    </Button>
                  )}
                  <Button 
                    variant="ghost" 
                    size="icon"
                    className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                    onClick={() => {
                      if (confirm(`Remove account ${account.username}?`)) {
                        deleteMutation.mutate({ id: account.id });
                      }
                    }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>

        {isAdding && (
          <div className="bg-card border border-border rounded-xl p-6 h-fit sticky top-8 animate-in slide-in-from-right-8 duration-300">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <UserCircle className="w-5 h-5 text-primary" /> New Identity
            </h3>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit((v) => createMutation.mutate({ data: v }))} className="space-y-4">
                <FormField
                  control={form.control}
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Username</FormLabel>
                      <FormControl>
                        <Input placeholder="Notch" {...field} className="bg-background" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Account Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className="bg-background">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="local">Local (Premium)</SelectItem>
                          <SelectItem value="offline">Offline / Cracked</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="pt-4 flex gap-3">
                  <Button type="button" variant="outline" className="flex-1" onClick={() => setIsAdding(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" className="flex-1" disabled={createMutation.isPending}>
                    {createMutation.isPending ? 'Adding...' : 'Add Account'}
                  </Button>
                </div>
              </form>
            </Form>
          </div>
        )}
      </div>
    </div>
  );
}