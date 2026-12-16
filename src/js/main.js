// ===================================
// Capim Cidreira Spa — Ponto de Entrada Principal (Main)
// ===================================

import { loadDynamicServices } from './catalog.js';
import { loadPromos } from './promotions.js';
import { initComboBuilder } from './combo-builder.js';
import { initCheckoutModal } from './checkout.js';
import { initAnimations } from './animations.js';

document.addEventListener('DOMContentLoaded', () => {
    // 1. Inicializar catálogo dinâmico de serviços do Supabase
    loadDynamicServices();

    // 2. Carregar promoções ativas da semana
    loadPromos();

    // 3. Inicializar o assistente "Monte Seu Ritual" (Combo Builder)
    initComboBuilder();

    // 4. Configurar listeners e validações do modal de checkout
    initCheckoutModal();

    // 5. Inicializar animações de scroll e parallax
    initAnimations();

    // 6. Verificar retorno do pagamento da InfinitePay na URL
    checkPaymentReturnURL();
});

function checkPaymentReturnURL() {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('payment') === 'processing') {
        alert('Recebemos o retorno do pagamento. A confirmação será feita pela InfinitePay antes de reservar sua sessão.');
        window.history.replaceState({}, document.title, window.location.pathname);
    }
}
