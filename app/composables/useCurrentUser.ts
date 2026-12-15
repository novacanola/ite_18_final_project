// Who is signed in. The backend gives us a JWT token at login; we keep it (and the basic user info) in cookies.
export type Permission =
  | 'addEquipment' | 'assign' | 'schedule' | 'recordMaintenance' | 'inspect' | 'manageSites' | 'manageUsers' | 'viewActivity'

export interface Me { user_id: number; full_name: string; email: string; role_name: string }

const ALLOWED: Record<string, Permission[]> = {
  Admin: ['addEquipment', 'assign', 'schedule', 'recordMaintenance', 'inspect', 'manageSites', 'manageUsers', 'viewActivity'],
  'Equipment Manager': ['addEquipment', 'assign', 'manageSites'],
  'Maintenance Staff': ['schedule', 'recordMaintenance', 'inspect']
}

export function useCurrentUser() {
  const { notify } = useDialog()
  const token = useCookie<string | null>('minex_token', { maxAge: 60 * 60 * 8, sameSite: 'lax' })
  const me = useCookie<Me | null>('minex_me', { maxAge: 60 * 60 * 8, sameSite: 'lax' })

  const user = computed(() => (token.value && me.value ? me.value : undefined))
  const isSignedIn = computed(() => !!user.value)
  const roleName = computed(() => user.value?.role_name ?? '')
  const can = (p: Permission) => !!ALLOWED[roleName.value]?.includes(p)

  // Call this with the response of POST /auth/login.
  // It accepts a few likely shapes – if your backend's response looks different (check Postman), adjust the lines below.
  function startSession(res: any) {
    const raw = res?.access_token ?? res?.accessToken ?? res?.token
    if (!raw) throw new Error('The server did not send a login token.')

    const u = res.user ?? res
    const roleValue = u.role?.roleName ?? u.role?.role_name ?? u.roleName ?? u.role_name ?? u.role
    token.value = String(raw)
    me.value = {
      user_id: Number(u.userId ?? u.user_id ?? u.id),
      full_name: String(u.fullName ?? u.full_name ?? ''),
      email: String(u.email ?? ''),
      role_name: typeof roleValue === 'string' ? roleValue : ''
    }
    return me.value
  }

  async function signOut() {
    // JWT logins have no server-side session, so signing out just forgets the token
    token.value = null
    me.value = null
    await navigateTo('/login')
    notify('You have been signed out')
  }

  return { token, user, isSignedIn, roleName, can, startSession, signOut }
}
