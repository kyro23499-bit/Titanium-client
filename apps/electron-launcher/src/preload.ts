import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('titaniumElectron', {
  isElectron: true,
  onLaunchProgress: (callback: (data: unknown) => void) => {
    ipcRenderer.on('launch-progress', (_event, data) => callback(data));
  },
  onLaunchClose: (callback: (code: number) => void) => {
    ipcRenderer.on('launch-close', (_event, code) => callback(code));
  },
  removeAllListeners: (channel: string) => {
    ipcRenderer.removeAllListeners(channel);
  },
});
