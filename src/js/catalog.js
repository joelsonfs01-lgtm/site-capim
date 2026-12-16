// ===================================
// Catálogo de Serviços do Spa
// ===================================

import { CONFIG, escHtml } from './config.js';
import { getSupabase } from './supabase-client.js';
import { openModal } from './checkout.js';

export async function loadDynamicServices() {
    const supabaseClient = getSupabase();
    if (!supabaseClient) return;

    const grids = {
        massage: document.getElementById('massage-grid'),
        feet: document.getElementById('feet-grid'),
        scalp: document.getElementById('scalp-grid'),
        combos: document.getElementById('combos-grid'),
        combo: document.getElementById('combos-grid'),
        voucher: document.getElementById('voucher-grid')
    };

    Object.values(grids).forEach(g => { if (g) g.innerHTML = ''; });

    const { data: services, error } = await supabaseClient
        .from('spa_services')
        .select('id, category, name, duration, price, description, details, image_url, featured, badge')
        .order('created_at', { ascending: true });

    if (error) {
        console.error("Erro ao buscar serviços:", error);
        Object.values(grids).forEach(g => {
            if (g) g.innerHTML = '<p style="color:rgba(255,255,255,0.5);text-align:center;padding:20px;">Não foi possível carregar os serviços. Tente novamente em instantes.</p>';
        });
        return;
    }

    if (!services || services.length === 0) {
        Object.values(grids).forEach(g => {
            if (g) g.innerHTML = '<p style="color:rgba(255,255,255,0.5);text-align:center;padding:20px;">Em breve novos serviços disponíveis.</p>';
        });
        return;
    }

    services.forEach(service => {
        const grid = grids[service.category];
        if (!grid) return;

        const isFeatured = service.featured;
        const badgeHtml = service.badge
            ? `<div class="service-badge">${escHtml(service.badge)}</div>` : '';
        const detailsHtml = (service.details && service.details.length > 0)
            ? `<ul class="service-details">${service.details.map(d => `<li>${escHtml(d)}</li>`).join('')}</ul>` : '';
        const priceFormatted = parseFloat(service.price).toFixed(2);

        const card = document.createElement('div');
        card.className = `service-card ${isFeatured ? 'service-card-featured' : ''}`;

        card.innerHTML = `
            <div class="service-header">
                <img class="service-thumb" src="${escHtml(service.image_url)}" alt="${escHtml(service.name)}" loading="lazy">
                <div class="${isFeatured ? 'service-info-wrap' : 'service-info'}">
                    ${badgeHtml}
                    <div class="service-info" style="${isFeatured ? 'padding:0;' : ''}">
                        <h3 class="service-name">${escHtml(service.name)}</h3>
                        <span class="service-duration">${escHtml(service.duration)}</span>
                    </div>
                </div>
                <span class="service-toggle">＋</span>
            </div>
            <div class="service-body">
                <img class="service-image" src="${escHtml(service.image_url)}" alt="${escHtml(service.name)}" loading="lazy">
                <p class="service-description">${escHtml(service.description)}</p>
                ${detailsHtml}
                <p class="service-price-display">R$ ${escHtml(priceFormatted)}</p>
                <div class="service-actions">
                    <button class="service-cta service-cta-buy"
                        data-service-id="${escHtml(service.id)}"
                        data-name="${escHtml(service.name)}"
                        data-price="${escHtml(String(service.price))}">
                        Comprar Agora
                    </button>
                    <a href="https://wa.me/${CONFIG.WHATSAPP_NUM}?text=${encodeURIComponent(`Olá! Gostaria de agendar: ${service.name} — ${service.duration} — R$ ${priceFormatted}`)}"
                        class="service-cta service-cta-whatsapp"
                        target="_blank" rel="noopener">
                        Agendar no WhatsApp
                    </a>
                </div>
            </div>
            <div class="service-line"></div>
        `;
        grid.appendChild(card);
    });

    initAccordion();
    initBuyButtons();
}

export function initAccordion() {
    document.querySelectorAll('.service-header').forEach(header => {
        header.addEventListener('click', () => {
            const card = header.closest('.service-card');
            if (!card) return;

            const isOpen = card.classList.contains('active');

            // Fechar outros cards abertos no mesmo container
            const siblingCards = card.parentElement.querySelectorAll('.service-card.active');
            siblingCards.forEach(c => {
                if (c !== card) c.classList.remove('active');
            });

            card.classList.toggle('active', !isOpen);
        });
    });
}

export function initBuyButtons() {
    document.querySelectorAll('.service-cta-buy').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const serviceId = btn.dataset.serviceId;
            const serviceName = btn.dataset.name;
            const servicePrice = parseFloat(btn.dataset.price);

            openModal({
                serviceId,
                serviceName,
                servicePrice
            });
        });
    });
}
