// ===================================
// Promoções da Semana
// ===================================

import { CONFIG, escHtml } from './config.js';
import { getSupabase } from './supabase-client.js';
import { openModal } from './checkout.js';
import { fetchWeeklyPromotion, promotionPeriod } from './weekly-promotion.js';

export async function loadPromos() {
    const supabaseClient = getSupabase();
    if (!supabaseClient) return;

    const promosGrid = document.getElementById('promos-grid');
    const promosEmpty = document.getElementById('promos-empty');
    const heroBanner = document.getElementById('heroPromoBanner');
    const promosSection = document.getElementById('promocoes');

    if (!promosGrid) return;

    const { data: promos, error } = await fetchWeeklyPromotion(supabaseClient);

    if (error) {
        console.error('Erro ao buscar promoções:', error);
        if (promosSection) promosSection.style.display = 'none';
        return;
    }

    const validPromos = (promos || []).filter(p => p.spa_services);

    if (validPromos.length === 0) {
        promosGrid.style.display = 'none';
        if (promosEmpty) promosEmpty.style.display = 'block';
        if (promosSection) promosSection.style.display = 'none';
        return;
    }

    if (heroBanner) heroBanner.style.display = 'inline-flex';

    promosGrid.innerHTML = '';
    validPromos.forEach((promo, index) => {
        const svc = promo.spa_services;
        const promoPrice = parseFloat(promo.promo_price);
        const origPrice = parseFloat(svc.price);
        const discount = origPrice > promoPrice
            ? Math.round(((origPrice - promoPrice) / origPrice) * 100)
            : null;

        const badgeLabel = promo.badge_label || 'Promoção';
        const discountHtml = discount
            ? `<span class="promo-price-original">R$ ${origPrice.toFixed(2)}</span>
               <span class="promo-discount-tag">-${discount}%</span>`
            : '';

        const card = document.createElement('div');
        card.className = 'promo-card';
        card.style.transitionDelay = `${index * 80}ms`;

        card.innerHTML = `
            <div class="promo-card-image-wrap">
                <img class="promo-card-image"
                     src="${escHtml(svc.image_url || 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=600&h=400&fit=crop')}"
                     alt="${escHtml(svc.name)}" loading="lazy">
                <div class="promo-badge">${escHtml(badgeLabel)}</div>
            </div>
            <div class="promo-card-body">
                <div class="promo-timer">
                    <span class="promo-timer-dot"></span>
                    Válida de ${escHtml(promotionPeriod(promo))}
                </div>
                <h3 class="promo-card-name">${escHtml(svc.name)}</h3>
                <p class="promo-card-duration">${escHtml(svc.duration)}</p>
                <p class="promo-card-description">${escHtml(svc.description)}</p>
                <div class="promo-card-pricing">
                    ${discountHtml}
                    <span class="promo-price-new">R$ ${promoPrice.toFixed(2)}</span>
                </div>
                <div class="promo-card-actions">
                    <button class="promo-cta-buy"
                        data-service-id="${escHtml(svc.id)}"
                        data-name="${escHtml(svc.name)}"
                        data-promo-price="${promoPrice}"
                        data-promo-id="${escHtml(promo.id)}">
                        🔥 Aproveitar
                    </button>
                    <a href="https://wa.me/${CONFIG.WHATSAPP_NUM}?text=${encodeURIComponent(`Olá! Vi a promoção da semana e gostaria de agendar: ${svc.name} — R$ ${promoPrice.toFixed(2)}`)}"
                       class="promo-cta-whatsapp" target="_blank" rel="noopener">
                        WhatsApp
                    </a>
                </div>
            </div>
        `;
        promosGrid.appendChild(card);
    });

    // Attach click events to promo buy buttons
    promosGrid.querySelectorAll('.promo-cta-buy').forEach(btn => {
        btn.addEventListener('click', () => {
            openModal({
                serviceId: btn.dataset.serviceId,
                serviceName: btn.dataset.name,
                servicePrice: parseFloat(btn.dataset.promoPrice),
                promotionId: btn.dataset.promoId
            });
        });
    });
}
