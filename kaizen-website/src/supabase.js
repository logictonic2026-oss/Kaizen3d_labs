import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

let recoveryUserId = null
const recoveryListeners = new Set()

export function getRecoveryUserId() {
	return recoveryUserId
}

export function subscribeToRecovery(listener) {
	recoveryListeners.add(listener)
	return () => { recoveryListeners.delete(listener) }
}

supabase.auth.onAuthStateChange((event, session) => {
	const userId = session?.user?.id ?? null
	const nextId = event === 'PASSWORD_RECOVERY' ? userId :
		recoveryUserId === userId ? recoveryUserId : null
	if (nextId === recoveryUserId) return
	recoveryUserId = nextId
	recoveryListeners.forEach(listener => listener())
})
