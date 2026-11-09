import { db } from './db/client'
import { workspaces } from './db/schema'
import { eq } from 'drizzle-orm'

export class WorkspaceManager {
  async saveWorkspace(id: string, name: string, layoutJson: string, tabsJson: string) {
    await db.insert(workspaces).values({ id, name, layoutJson, tabsJson }).onConflictDoUpdate({
      target: workspaces.id,
      set: { layoutJson, tabsJson }
    })
  }

  async loadWorkspace(id: string) {
    const res = await db.select().from(workspaces).where(eq(workspaces.id, id))
    return res[0] || null
  }
}
