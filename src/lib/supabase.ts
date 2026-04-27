import { createClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'

const fallbackProjectRef = 'wgcfpxciqavuqytswvbk'
const defaultSupabaseUrl = `https://${fallbackProjectRef}.supabase.co`

const envUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const envKey =
	(import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ??
	(import.meta.env.VITE_SUPABASE_KEY as string | undefined)

const supabaseUrl = (envUrl ?? defaultSupabaseUrl).trim()
const supabaseKey = (envKey ?? '').trim()

function isValidHttpUrl(value: string): boolean {
	try {
		const url = new URL(value)
		return url.protocol === 'http:' || url.protocol === 'https:'
	} catch {
		return false
	}
}

export const isSupabaseConfigured = isValidHttpUrl(supabaseUrl) && supabaseKey.length > 0

export const supabase: SupabaseClient | null = isSupabaseConfigured
	? createClient(supabaseUrl, supabaseKey)
	: null

if (!isSupabaseConfigured) {
	console.warn(
		'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env to enable cloud sync.',
	)
}