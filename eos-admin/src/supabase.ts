import { createClient } from '@supabase/supabase-js'

// Anon (public) key only. The service-role key must never be used here.
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL as string,
  import.meta.env.VITE_SUPABASE_ANON_KEY as string,
)