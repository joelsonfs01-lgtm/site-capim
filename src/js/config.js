// ===================================
// Capim Cidreira Spa — Configurações
// Centralização de constantes do sistema
// ===================================

export const CONFIG = {
    SUPABASE_URL: import.meta.env?.VITE_SUPABASE_URL || "https://fohlocbpwsqxseiwnzvl.supabase.co",
    SUPABASE_KEY: import.meta.env?.VITE_SUPABASE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZvaGxvY2Jwd3NxeHNlaXduenZsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQzNTE2MDcsImV4cCI6MjA5OTkyNzYwN30.82UZCkB8fGGTKLtXFsaQEbXiTQjCYzzw9DquyYgQJfY",
    INFINITE_TAG: import.meta.env?.VITE_INFINITE_TAG || "edilene-barbosa-ck7",
    WHATSAPP_NUM: import.meta.env?.VITE_WHATSAPP_NUM || "5534998080654",
    SITE_URL: import.meta.env?.VITE_SITE_URL || "https://capimcidreiraspa.com.br",
    API_CHECKOUT_ENDPOINT: "/api/create-checkout.php"
};

export function escHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}
