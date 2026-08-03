export const ipc = (window as any).arix
  ? {
      createTab: (url: string, profileId?: string, isIncognito?: boolean) =>
        (window as any).arix.createTab(url, profileId, isIncognito),
      activateTab: (id: string) => (window as any).arix.activateTab(id),
      destroyTab: (id: string) => (window as any).arix.destroyTab(id),
      navigateTab: (id: string, url: string) => (window as any).arix.navigateTab(id, url),
      updateTabBounds: (rect: any) => (window as any).arix.updateTabBounds(rect),
      saveWorkspace: (name: string, layoutJson: string, tabsJson?: string) =>
        (window as any).arix.saveWorkspace(name, layoutJson, tabsJson),
      loadWorkspace: (id: string) => (window as any).arix.loadWorkspace(id),
      loadExtension: () => (window as any).arix.loadExtension(),
      listDirectory: (path: string) => (window as any).arix.listDirectory(path),
      filesGetMetadata: (filePath: string) => (window as any).arix.filesGetMetadata(filePath),
      filesGetPreview: (filePath: string) => (window as any).arix.filesGetPreview(filePath),
      filesGetTags: (filePath: string) => (window as any).arix.filesGetTags(filePath),
      filesSetTags: (filePath: string, tags: string[]) =>
        (window as any).arix.filesSetTags(filePath, tags),
      filesGetColors: () => (window as any).arix.filesGetColors(),
      filesSetColor: (filePath: string, color: string) =>
        (window as any).arix.filesSetColor(filePath, color),
      filesGetFavorites: () => (window as any).arix.filesGetFavorites(),
      filesAddFavorite: (folder: { name: string; path: string }) =>
        (window as any).arix.filesAddFavorite(folder),
      filesRemoveFavorite: (id: string) => (window as any).arix.filesRemoveFavorite(id),
      filesGetSmartFolders: () => (window as any).arix.filesGetSmartFolders(),
      filesSaveSmartFolder: (folder: { name: string; rule: string }) =>
        (window as any).arix.filesSaveSmartFolder(folder),
      filesDeleteSmartFolder: (id: string) => (window as any).arix.filesDeleteSmartFolder(id),
      filesFindDuplicates: (searchPath: string) =>
        (window as any).arix.filesFindDuplicates(searchPath),
      filesCompareFiles: (path1: string, path2: string) =>
        (window as any).arix.filesCompareFiles(path1, path2),
      filesGetFolderSize: (folderPath: string) =>
        (window as any).arix.filesGetFolderSize(folderPath),
      filesGetRecentChanges: (limit?: number) => (window as any).arix.filesGetRecentChanges(limit),
      filesGetFileSize: (filePath: string) => (window as any).arix.filesGetFileSize(filePath),
      filesGetDirectorySize: (dirPath: string) =>
        (window as any).arix.filesGetDirectorySize(dirPath)
    }
  : {
      // mock for browser
      createTab: async (_url: string, _profileId?: string, _isIncognito?: boolean) => 'mock-id',
      activateTab: async (_id: string) => {},
      destroyTab: async (_id: string) => {},
      navigateTab: async (_id: string, _url: string) => {},
      updateTabBounds: async (_rect: any) => {},
      saveWorkspace: async (_name: string, _layoutJson: string, _tabsJson?: string) => {},
      loadWorkspace: async (_id: string) => null,
      loadExtension: async () => ({ success: false }),
      listDirectory: async (_path: string) => [],
      filesGetMetadata: async (_filePath: string) => ({ error: 'mock' }),
      filesGetPreview: async (_filePath: string) => ({ error: 'mock' }),
      filesGetTags: async (_filePath: string) => [],
      filesSetTags: async (_filePath: string, _tags: string[]) => ({ success: true }),
      filesGetColors: async () => ({}),
      filesSetColor: async (_filePath: string, _color: string) => ({ success: true }),
      filesGetFavorites: async () => [],
      filesAddFavorite: async (_folder: { name: string; path: string }) => ({
        success: true,
        favorites: []
      }),
      filesRemoveFavorite: async (_id: string) => ({ success: true, favorites: [] }),
      filesGetSmartFolders: async () => [],
      filesSaveSmartFolder: async (_folder: { name: string; rule: string }) => ({
        success: true,
        folders: []
      }),
      filesDeleteSmartFolder: async (_id: string) => ({ success: true, folders: [] }),
      filesFindDuplicates: async (_searchPath: string) => ({ success: true, duplicates: [] }),
      filesCompareFiles: async (_path1: string, _path2: string) => ({ identical: false, diff: '' }),
      filesGetFolderSize: async (_folderPath: string) => ({ success: true, size: 0 }),
      filesGetRecentChanges: async (_limit?: number) => [],
      filesGetFileSize: async (_filePath: string) => ({ size: 0 }),
      filesGetDirectorySize: async (_dirPath: string) => ({ size: 0 })
    }
