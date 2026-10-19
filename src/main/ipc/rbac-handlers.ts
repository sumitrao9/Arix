import { ipcMain } from 'electron'
import {
  getPermissions,
  getRoles,
  getRoleById,
  createRole,
  updateRole,
  deleteRole,
  getUserRoles,
  assignRole,
  removeUserRole,
  hasPermission
} from '../services/rbac'

export function setupRBACHandlers() {
  const ALL_CHANNELS = [
    'rbac:roles',
    'rbac:permissions',
    'rbac:userRoles',
    'rbac:createRole',
    'rbac:updateRole',
    'rbac:deleteRole',
    'rbac:assignRole',
    'rbac:removeRole'
  ]
  for (const ch of ALL_CHANNELS) {
    try {
      ipcMain.removeHandler(ch)
    } catch {
      /* */
    }
  }

  ipcMain.handle('rbac:roles', async () => {
    try {
      return { success: true, roles: getRoles() }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('rbac:permissions', async () => {
    try {
      return { success: true, permissions: getPermissions() }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('rbac:userRoles', async (_, { userId }) => {
    try {
      return { success: true, userRoles: getUserRoles(userId) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('rbac:createRole', async (_, role) => {
    try {
      return { success: true, role: createRole(role) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('rbac:updateRole', async (_, { id, updates }) => {
    try {
      return { success: true, role: updateRole(id, updates) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('rbac:deleteRole', async (_, { id }) => {
    try {
      return { success: deleteRole(id) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('rbac:assignRole', async (_, { userId, roleId }) => {
    try {
      return { success: true, userRole: assignRole(userId, roleId) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })

  ipcMain.handle('rbac:removeRole', async (_, { userId, roleId }) => {
    try {
      return { success: removeUserRole(userId, roleId) }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  })
}
