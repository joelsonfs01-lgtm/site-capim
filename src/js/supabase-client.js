// ===================================
// Cliente do Supabase (Singleton)
// ===================================
import { CONFIG } from './config.js';

let supabaseClient = null;

export function getSupabase() {
    if (!supabaseClient) {
        if (typeof window.supabase !== 'undefined' && window.supabase.createClient) {
            supabaseClient = window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_KEY);
        } else {
            console.error("Supabase SDK não foi carregado via CDN ou bundler.");
        }
    }
    return supabaseClient;
}
