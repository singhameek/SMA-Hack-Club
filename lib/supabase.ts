import { createClient, SupabaseClient } from '@supabase/supabase-js'

let instance: SupabaseClient | null = null

export const getSupabase = (): SupabaseClient => {
    if (typeof window === 'undefined') {
        return createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://placeholder.supabase.co',
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? 'placeholder'
        )
    }

    if (!instance) {
        instance = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '',
        )
    }
    return instance
}