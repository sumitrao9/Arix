import { getContainer } from './container'
import { ForbiddenError } from './errors'
import { hasPermission } from '../services/rbac'

export interface AuthContext {
  userId?: string
  roleId?: string
  permissions: string[]
}

export function authMiddleware(requiredPermission?: string) {
  return async (ctx: any, next: () => Promise<any>) => {
    const container = getContainer()
    const userId = ctx.args[0]?.userId || 'anonymous'

    let permissions: string[] = []
    const userRoles = (container.store.get('rbac.userRoles') as any[]) || []
    const roles = (container.store.get('rbac.roles') as any[]) || []

    for (const ur of userRoles) {
      if (ur.userId === userId) {
        const role = roles.find((r) => r.id === ur.roleId)
        if (role) {
          permissions = permissions.concat(role.permissions || [])
        }
      }
    }

    if (
      requiredPermission &&
      !permissions.includes(requiredPermission) &&
      !permissions.includes('*')
    ) {
      throw new ForbiddenError(`Missing permission: ${requiredPermission}`)
    }

    ctx.user = { userId, permissions }
    return next()
  }
}

export function rbacMiddleware(permission: string) {
  return async (ctx: any, next: () => Promise<any>) => {
    const container = getContainer()
    const userId = ctx.args[0]?.userId || 'anonymous'

    if (!hasPermission(userId, permission)) {
      throw new ForbiddenError(`Missing permission: ${permission}`)
    }

    return next()
  }
}
