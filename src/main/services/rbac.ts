import Store from 'electron-store'
import log from 'electron-log'

const StoreClass = typeof Store === 'function' ? Store : (Store as any).default
const store = new StoreClass()

export interface Role {
  id: string
  name: string
  description: string
  permissions: string[]
  createdAt: number
  updatedAt: number
}

export interface Permission {
  id: string
  key: string
  label: string
  module: string
  description: string
}

export interface UserRole {
  id: string
  userId: string
  roleId: string
  createdAt: number
}

function now() {
  return Date.now()
}

const DEFAULT_PERMISSIONS: Permission[] = [
  { id: 'perm-1', key: 'leads.read', label: 'View Leads', module: 'leads', description: '' },
  { id: 'perm-2', key: 'leads.write', label: 'Edit Leads', module: 'leads', description: '' },
  {
    id: 'perm-3',
    key: 'campaigns.read',
    label: 'View Campaigns',
    module: 'campaigns',
    description: ''
  },
  {
    id: 'perm-4',
    key: 'campaigns.write',
    label: 'Edit Campaigns',
    module: 'campaigns',
    description: ''
  },
  { id: 'perm-5', key: 'billing.read', label: 'View Billing', module: 'billing', description: '' },
  { id: 'perm-6', key: 'billing.write', label: 'Edit Billing', module: 'billing', description: '' },
  { id: 'perm-7', key: 'team.read', label: 'View Team', module: 'team', description: '' },
  { id: 'perm-8', key: 'team.write', label: 'Manage Team', module: 'team', description: '' },
  {
    id: 'perm-9',
    key: 'settings.read',
    label: 'View Settings',
    module: 'settings',
    description: ''
  },
  {
    id: 'perm-10',
    key: 'settings.write',
    label: 'Edit Settings',
    module: 'settings',
    description: ''
  }
]

export function getPermissions(): Permission[] {
  const perms = (store.get('rbac.permissions') as Permission[]) || DEFAULT_PERMISSIONS
  if (!store.get('rbac.permissions')) store.set('rbac.permissions', perms)
  return perms
}

export function getRoles(): Role[] {
  return (store.get('rbac.roles') as Role[]) || []
}

export function getRoleById(id: string): Role | null {
  return (store.get('rbac.roles') as Role[])?.find((r) => r.id === id) || null
}

export function createRole(options: {
  name: string
  description?: string
  permissions?: string[]
}): Role {
  const r: Role = {
    id: `role-${now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: options.name,
    description: options.description || '',
    permissions: options.permissions || [],
    createdAt: now(),
    updatedAt: now()
  }
  const roles = getRoles()
  roles.push(r)
  store.set('rbac.roles', roles)
  return r
}

export function updateRole(
  id: string,
  updates: Partial<Omit<Role, 'id' | 'createdAt'>>
): Role | null {
  const roles = getRoles()
  const idx = roles.findIndex((r) => r.id === id)
  if (idx === -1) return null
  roles[idx] = { ...roles[idx], ...updates, updatedAt: now() }
  store.set('rbac.roles', roles)
  return roles[idx]
}

export function deleteRole(id: string): boolean {
  const roles = getRoles()
  const filtered = roles.filter((r) => r.id !== id)
  if (filtered.length === roles.length) return false
  store.set('rbac.roles', filtered)
  const userRoles = (store.get('rbac.userRoles') as UserRole[]) || []
  store.set(
    'rbac.userRoles',
    userRoles.filter((ur) => ur.roleId !== id)
  )
  return true
}

export function getUserRoles(userId: string): UserRole[] {
  return (store.get('rbac.userRoles') as UserRole[])?.filter((ur) => ur.userId === userId) || []
}

export function assignRole(userId: string, roleId: string): UserRole {
  const userRoles = (store.get('rbac.userRoles') as UserRole[]) || []
  const existing = userRoles.find((ur) => ur.userId === userId && ur.roleId === roleId)
  if (existing) return existing
  const ur: UserRole = {
    id: `ur-${now()}-${Math.random().toString(36).slice(2, 8)}`,
    userId,
    roleId,
    createdAt: now()
  }
  userRoles.push(ur)
  store.set('rbac.userRoles', userRoles)
  return ur
}

export function removeUserRole(userId: string, roleId: string): boolean {
  const userRoles = (store.get('rbac.userRoles') as UserRole[]) || []
  const filtered = userRoles.filter((ur) => !(ur.userId === userId && ur.roleId === roleId))
  if (filtered.length === userRoles.length) return false
  store.set('rbac.userRoles', filtered)
  return true
}

export function hasPermission(userId: string, permissionKey: string): boolean {
  const userRoleList = getUserRoles(userId)
  const allRoles = getRoles()
  for (const ur of userRoleList) {
    const role = allRoles.find((r) => r.id === ur.roleId)
    if (role?.permissions.includes(permissionKey)) return true
  }
  return false
}
