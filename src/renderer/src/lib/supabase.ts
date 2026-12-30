import { createClient } from '@supabase/supabase-js'

const supabaseURL = import.meta.env.RENDERER_VITE_SUPABASE_URL
const anonKey = import.meta.env.RENDERER_VITE_SUPABASE_ANON_KEY

if (!supabaseURL || !anonKey) {
  throw new Error('Missing supabase env vars. check your .env files')
}

export const supabase = createClient(supabaseURL, anonKey)
