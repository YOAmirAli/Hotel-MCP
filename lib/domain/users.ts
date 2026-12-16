import type { UserRole } from '@/lib/auth/jwt'

/**
 * User account hierarchy (SDS 3.3.1).
 *
 *   UserAccount (abstract)
 *   ├── GuestUser
 *   ├── ReceptionistUser
 *   ├── ManagerUser
 *   ├── StaffUser
 *   └── AdminUser       overrides canAccess() to allow every area
 *
 * The proxy builds one of these from the verified token and asks `canAccess(path)`;
 * the subclass decides (polymorphism), so there is no role if/else chain in the proxy.
 */

/** Areas that belong to one role. Paths outside these areas are open to any logged-in user. */
const PROTECTED_AREAS: Record<string, readonly string[]> = {
  admin: ['/admin', '/api/admin'],
  hotel_manager: ['/manager', '/api/manager'],
  receptionist: ['/receptionist', '/api/receptionist'],
  staff: ['/staff', '/api/staff'],
}

function isInArea(pathname: string, area: string): boolean {
  return pathname === area || pathname.startsWith(area + '/')
}

export abstract class UserAccount {
  readonly #userId: number
  readonly #hotelId: number | null

  constructor(userId: number, hotelId?: number | null) {
    this.#userId = userId
    this.#hotelId = hotelId ?? null
  }

  get userId(): number {
    return this.#userId
  }

  get hotelId(): number | null {
    return this.#hotelId
  }

  abstract get role(): UserRole

  /** Where this user lands after logging in. */
  abstract getDashboardRoute(): string

  /** Permission strings this role holds. */
  abstract getPermissions(): readonly string[]

  hasPermission(permission: string): boolean {
    const permissions = this.getPermissions()
    return permissions.includes('*') || permissions.includes(permission)
  }

  /** May this user open `pathname`? Blocked only from areas that belong to another role. */
  canAccess(pathname: string): boolean {
    for (const [owner, areas] of Object.entries(PROTECTED_AREAS)) {
      if (owner === this.role) continue
      if (areas.some((area) => isInArea(pathname, area))) return false
    }
    return true
  }
}

export class GuestUser extends UserAccount {
  get role(): UserRole {
    return 'guest'
  }
  getDashboardRoute(): string {
    return '/dashboard'
  }
  getPermissions(): readonly string[] {
    return ['read:own-bookings', 'create:booking', 'update:own-profile']
  }
}

export class ReceptionistUser extends UserAccount {
  get role(): UserRole {
    return 'receptionist'
  }
  getDashboardRoute(): string {
    return '/receptionist'
  }
  getPermissions(): readonly string[] {
    return ['read:own-rooms', 'create:booking', 'read:hotel-bookings', 'update:booking']
  }
}

export class ManagerUser extends UserAccount {
  get role(): UserRole {
    return 'hotel_manager'
  }
  getDashboardRoute(): string {
    return '/manager'
  }
  getPermissions(): readonly string[] {
    return ['read:own-hotel', 'update:own-hotel', 'read:own-rooms', 'update:own-rooms', 'read:hotel-bookings', 'update:booking']
  }
}

export class StaffUser extends UserAccount {
  get role(): UserRole {
    return 'staff'
  }
  getDashboardRoute(): string {
    return '/staff'
  }
  getPermissions(): readonly string[] {
    return ['read:hotel-bookings', 'update:booking', 'read:rooms', 'update:rooms']
  }
}

export class AdminUser extends UserAccount {
  get role(): UserRole {
    return 'admin'
  }
  getDashboardRoute(): string {
    return '/admin'
  }
  getPermissions(): readonly string[] {
    return ['*']
  }
  canAccess(): boolean {
    return true // the platform admin may open every area
  }
}

/** Builds the right subclass for a role taken from a verified token. */
export function createUserAccount(role: string, userId: number, hotelId?: number | null): UserAccount {
  switch (role) {
    case 'admin':
      return new AdminUser(userId, hotelId)
    case 'hotel_manager':
      return new ManagerUser(userId, hotelId)
    case 'receptionist':
      return new ReceptionistUser(userId, hotelId)
    case 'staff':
      return new StaffUser(userId, hotelId)
    default:
      return new GuestUser(userId, hotelId)
  }
}
