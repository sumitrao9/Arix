import { dialog, session } from 'electron'

export async function loadUnpackedExtension() {
  const { filePaths, canceled } = await dialog.showOpenDialog({
    title: 'Select Unpacked Extension Folder',
    properties: ['openDirectory']
  })
  if (canceled || !filePaths[0]) return { success: false }
  try {
    // Electron loadExtension is available directly on the session instance
    const ext = await session.defaultSession.loadExtension(filePaths[0], {
      allowFileAccess: true
    })
    return { success: true, name: ext.name, id: ext.id }
  } catch (err: any) {
    return { success: false, error: err.message }
  }
}
