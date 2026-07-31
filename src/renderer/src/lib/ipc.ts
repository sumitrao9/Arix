export const ipc = (window as any).arix
  ? {
      createTab: (url: string, profileId?: string, isIncognito?: boolean) =>
        (window as any).arix.createTab(url, profileId, isIncognito),
      activateTab: (id: string) => (window as any).arix.activateTab(id),
      destroyTab: (id: string) => (window as any).arix.destroyTab(id),
      navigateTab: (id: string, url: string) => (window as any).arix.navigateTab(id, url),
      updateTabBounds: (rect: any) => (window as any).arix.updateTabBounds(rect),
      saveWorkspace: (id: string, name: string, layoutJson: string, tabsJson: string) =>
        (window as any).arix.saveWorkspace(id, name, layoutJson, tabsJson),
      loadWorkspace: (id: string) => (window as any).arix.loadWorkspace(id),
      loadExtension: () => (window as any).arix.loadExtension(),
      listDirectory: (path: string) => (window as any).arix.listDirectory(path)
    }
  : {
      // mock for browser
      createTab: async (_url: string, _profileId?: string, _isIncognito?: boolean) => 'mock-id',
      activateTab: async (_id: string) => {},
      destroyTab: async (_id: string) => {},
      navigateTab: async (_id: string, _url: string) => {},
      updateTabBounds: async (_rect: any) => {},
      saveWorkspace: async (
        _id: string,
        _name: string,
        _layoutJson: string,
        _tabsJson: string
      ) => {},
      loadWorkspace: async (_id: string) => null,
      loadExtension: async () => ({ success: false }),
      listDirectory: async (_path: string) => []
    }
