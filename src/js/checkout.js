// ===================================
// Modal de Checkout e Integração com API
// ===================================

import { CONFIG, escHtml } from './config.js';

let pendingOrder = null;

export function initCheckoutModal() {
    const modal = document.getElementById('checkoutModal');
    const closeBtn = document.getElementById('closeModalBtn');
    const form = document.getElementById('checkoutForm');
    const confirmBtn = document.getElementById('confirmPurchaseBtn');

    if (!modal) return;

    if (closeBtn) {
        closeBtn.addEventListener('click', closeModal);
    }

    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
    });

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!pendingOrder) return;

            const nameInput = document.getElementById('customerName');
            const emailInput = document.getElementById('customerEmail');
            const phoneInput = document.getElementById('customerPhone');

            const customerName = nameInput ? nameInput.value.trim() : '';
            const customerEmail = emailInput ? emailInput.value.trim() : '';
            const customerPhone = phoneInput ? phoneInput.value.trim() : '';

            if (!customerName || !customerEmail || !customerPhone) {
                alert('Por favor, preencha seu nome, e-mail e WhatsApp.');
                return;
            }

            if (confirmBtn) {
                confirmBtn.disabled = true;
                confirmBtn.textContent = 'Gerando pagamento seguro...';
            }

            try {
                // Chamada à API segura no servidor para validação de preço e link da InfinitePay
                const response = await fetch(CONFIG.API_CHECKOUT_ENDPOINT, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        service_id: pendingOrder.serviceId || null,
                        promotion_id: pendingOrder.promotionId || null,
                        combo_items: pendingOrder.comboItems || null,
                        customer_name: customerName,
                        customer_email: customerEmail,
                        customer_phone: customerPhone
                    })
                });

                const result = await response.json().catch(() => ({}));

                if (result.ok && result.checkout_url) {
                    window.location.href = result.checkout_url;
                } else {
                    throw new Error(result.error || 'Não foi possível iniciar o pagamento.');
                }
            } catch (err) {
                console.error('Erro ao iniciar pagamento:', err);
                alert('Não foi possível iniciar o pagamento agora. Tente novamente em alguns minutos ou agende pelo WhatsApp.');
            } finally {
                if (confirmBtn) {
                    confirmBtn.disabled = false;
                    confirmBtn.textContent = 'Ir para Pagamento Seguro';
                }
            }
        });
    }
}

export function openModal(orderInfo) {
    pendingOrder = orderInfo;
    const modal = document.getElementById('checkoutModal');
    const serviceNameEl = document.getElementById('modalServiceName');
    const servicePriceEl = document.getElementById('modalServicePrice');

    if (serviceNameEl) serviceNameEl.textContent = pendingOrder.serviceName;
    if (servicePriceEl) servicePriceEl.textContent = `R$ ${parseFloat(pendingOrder.servicePrice).toFixed(2)}`;

    if (modal) modal.style.display = 'flex';
}

export function closeModal() {
    const modal = document.getElementById('checkoutModal');
    if (modal) modal.style.display = 'none';
    pendingOrder = null;
}
