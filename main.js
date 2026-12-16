import { createClient } from '@supabase/supabase-js';
import { initVoucherBuilder } from './src/js/voucher-builder.js';
import { fetchWeeklyPromotion, promotionPeriod } from './src/js/weekly-promotion.js';

document.addEventListener('DOMContentLoaded', () => {
    // ===================================
    // Configurações
    // ===================================
    const SUPABASE_URL = "https://fohlocbpwsqxseiwnzvl.supabase.co";
    const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZvaGxvY2Jwd3NxeHNlaXduenZsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQzNTE2MDcsImV4cCI6MjA5OTkyNzYwN30.82UZCkB8fGGTKLtXFsaQEbXiTQjCYzzw9DquyYgQJfY";
    const INFINITE_TAG = "edilene-barbosa-ck7";
    const WHATSAPP_NUM = "5534998080654";
    const SITE_URL     = "https://capimcidreiraspa.com.br";
    const API_ENDPOINT = "/api/create-checkout.php";

    let supabaseClient = null;
    let catalogServicesPromise = null;

    supabaseClient = createClient(SUPABASE_URL, SUPABASE_KEY);

    function getCatalogServices() {
        if (!supabaseClient) return Promise.resolve({ data: null, error: new Error('Supabase unavailable.') });

        if (!catalogServicesPromise) {
            catalogServicesPromise = supabaseClient
                .from('spa_services')
                .select('id, category, name, duration, price, description, details, image_url, featured, badge, created_at')
                .order('created_at', { ascending: true });
        }

        return catalogServicesPromise;
    }

    function escHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    let pendingOrder = null;
    let lastFocusedElement = null;
    let voucherBuilder = null;

    // ===================================
    // Navegação inferior e modal "Sobre"
    // ===================================
    const menuToggleBtn = document.getElementById('menuToggleBtn');
    const menuDropup = document.getElementById('menuDropup');
    const aboutModal = document.getElementById('aboutModal');
    const aboutModalClose = document.getElementById('aboutModalClose');
    const dropupAboutBtn = document.getElementById('dropupAboutBtn');
    const privacyModal = document.getElementById('privacyModal');
    const privacyModalClose = document.getElementById('privacyModalClose');
    const checkoutPrivacyBtn = document.getElementById('checkoutPrivacyBtn');
    const footerPrivacyBtn = document.getElementById('footerPrivacyBtn');

    function isModalOpen(modal) {
        return Boolean(modal && modal.style.display !== 'none');
    }

    function updatePageScroll() {
        const checkout = document.getElementById('checkoutModal');
        document.body.style.overflow = (voucherBuilder?.isOpen() || isModalOpen(aboutModal) || isModalOpen(checkout) || isModalOpen(privacyModal)) ? 'hidden' : '';
    }

    function closeDropup() {
        if (!menuDropup || !menuToggleBtn) return;
        menuDropup.classList.remove('active');
        menuDropup.setAttribute('aria-hidden', 'true');
        menuToggleBtn.setAttribute('aria-expanded', 'false');
        menuToggleBtn.textContent = 'Menu';
    }

    function toggleDropup() {
        if (!menuDropup || !menuToggleBtn) return;
        const willOpen = !menuDropup.classList.contains('active');
        menuDropup.classList.toggle('active', willOpen);
        menuDropup.setAttribute('aria-hidden', String(!willOpen));
        menuToggleBtn.setAttribute('aria-expanded', String(willOpen));
        menuToggleBtn.textContent = willOpen ? 'Fechar' : 'Menu';
    }

    function openAboutModal() {
        if (!aboutModal) return;
        lastFocusedElement = document.activeElement;
        closeDropup();
        aboutModal.style.display = 'flex';
        aboutModal.setAttribute('aria-hidden', 'false');
        updatePageScroll();
        requestAnimationFrame(() => aboutModalClose?.focus());
    }

    function closeAboutModal({ restoreFocus = true } = {}) {
        if (!aboutModal) return;
        aboutModal.style.display = 'none';
        aboutModal.setAttribute('aria-hidden', 'true');
        updatePageScroll();
        if (restoreFocus && lastFocusedElement instanceof HTMLElement) {
            lastFocusedElement.focus();
        }
    }

    function openPrivacyModal() {
        if (!privacyModal) return;
        lastFocusedElement = document.activeElement;
        closeDropup();
        privacyModal.style.display = 'flex';
        privacyModal.setAttribute('aria-hidden', 'false');
        updatePageScroll();
        requestAnimationFrame(() => privacyModalClose?.focus());
    }

    function closePrivacyModal({ restoreFocus = true } = {}) {
        if (!privacyModal) return;
        privacyModal.style.display = 'none';
        privacyModal.setAttribute('aria-hidden', 'true');
        updatePageScroll();
        if (restoreFocus && lastFocusedElement instanceof HTMLElement) {
            lastFocusedElement.focus();
        }
    }

    if (menuToggleBtn) menuToggleBtn.addEventListener('click', toggleDropup);
    document.querySelectorAll('.menu-dropup-link').forEach(link => {
        link.addEventListener('click', closeDropup);
    });
    if (dropupAboutBtn) {
        dropupAboutBtn.addEventListener('click', event => {
            event.preventDefault();
            openAboutModal();
        });
    }
    if (aboutModalClose) aboutModalClose.addEventListener('click', () => closeAboutModal());
    if (aboutModal) {
        aboutModal.addEventListener('click', event => {
            if (event.target === aboutModal) closeAboutModal();
        });
    }
    [checkoutPrivacyBtn, footerPrivacyBtn].filter(Boolean).forEach(button => {
        button.addEventListener('click', openPrivacyModal);
    });
    if (privacyModalClose) privacyModalClose.addEventListener('click', () => closePrivacyModal());
    if (privacyModal) {
        privacyModal.addEventListener('click', event => {
            if (event.target === privacyModal) closePrivacyModal();
        });
    }
    document.addEventListener('click', event => {
        if (menuDropup && menuToggleBtn && !menuDropup.contains(event.target) && !menuToggleBtn.contains(event.target)) {
            closeDropup();
        }
    });

    // Parallax no Hero
    const heroSplit  = document.querySelector('.hero-split');
    const leftPanel  = document.querySelector('.hero-panel-left');
    const rightPanel = document.querySelector('.hero-panel-right');
    if (heroSplit && window.innerWidth > 1024 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        heroSplit.addEventListener('mousemove', e => {
            const mx = (e.clientX / window.innerWidth  - 0.5) * 20;
            const my = (e.clientY / window.innerHeight - 0.5) * 20;
            if (leftPanel)  leftPanel.style.transform  = `translate(${-mx}px, ${-my}px)`;
            if (rightPanel) rightPanel.style.transform = `translate(${mx}px, ${my}px)`;
        });
    }

    // Detectar retorno de pagamento
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('payment') === 'processing') {
        alert('Recebemos o retorno do pagamento. A compra depende da confirmação pela InfinitePay. Após a confirmação, combine seu atendimento pelo WhatsApp: a compra não reserva um horário automaticamente.');
        window.history.replaceState({}, document.title, window.location.pathname);
    }

    // ===================================
    // Carregar Serviços do Catálogo
    // ===================================
    async function loadDynamicServices() {
        if (!supabaseClient) return;

        const grids = {
            massage : document.getElementById('massage-grid'),
            feet    : document.getElementById('feet-grid'),
            scalp   : document.getElementById('scalp-grid'),
            voucher : document.getElementById('voucher-grid')
        };
        Object.values(grids).forEach(g => { if (g) g.innerHTML = ''; });

        const { data: services, error } = await getCatalogServices();

        if (error || !services) {
            console.error("Erro ao buscar serviços:", error);
            return;
        }

        // Renderiza apenas categorias padrão no acordeão
        services.forEach(service => {
            const cat = String(service.category || '').toLowerCase().trim();
            if (cat.includes('combo')) return; // Combos vão para a seção de Combos Exclusivos

            const grid = grids[cat];
            if (!grid) return;

            const isFeatured = service.featured;
            const badgeHtml  = service.badge ? `<div class="service-badge">${escHtml(service.badge)}</div>` : '';
            const detailsHtml = (service.details && Array.isArray(service.details) && service.details.length > 0)
                ? `<ul class="service-details">${service.details.map(d => `<li>${escHtml(d)}</li>`).join('')}</ul>` : '';
            const priceFormatted = parseFloat(service.price).toFixed(2);
            const serviceBodyId = `service-body-${service.id}`;

            const card = document.createElement('div');
            card.className = `service-card ${isFeatured ? 'service-card-featured' : ''}`;

            card.innerHTML = `
                <div class="service-header" role="button" tabindex="0" aria-expanded="false" aria-controls="${escHtml(serviceBodyId)}">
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
                <div class="service-body" id="${escHtml(serviceBodyId)}" aria-hidden="true">
                    <img class="service-image" src="${escHtml(service.image_url)}" alt="${escHtml(service.name)}" loading="lazy">
                    <p class="service-description">${escHtml(service.description)}</p>
                    ${detailsHtml}
                    <p class="service-price-display">R$ ${escHtml(priceFormatted)}</p>
                    <div class="service-actions">
                        <button class="service-cta service-cta-buy"
                            data-service-id="${escHtml(service.id)}"
                            data-name="${escHtml(service.name)}"
                            data-price="${escHtml(String(service.price))}" data-category="${escHtml(cat)}">
                            ${cat === 'voucher' ? 'Personalizar voucher' : 'Comprar Agora'}
                        </button>
                        <a href="https://wa.me/${WHATSAPP_NUM}?text=${encodeURIComponent(`Olá! Gostaria de agendar: ${service.name} — ${service.duration} — R$ ${priceFormatted}`)}"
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
        initAnimations();
        initBuyButtons();
    }

    // ===================================
    // Carregar Combos Exclusivos
    // ===================================
    async function loadPrebuiltCombos() {
        const grid  = document.getElementById('combo-preset-grid');
        const empty = document.getElementById('combo-preset-empty');
        if (!grid || !supabaseClient) return;

        // 1. Buscar todos os serviços da tabela spa_services
        const { data: allServices, error: svcErr } = await getCatalogServices();

        if (svcErr) {
            console.error("Erro ao buscar serviços:", svcErr);
        }

        // Tentar buscar da tabela legado spa_combos (se houver registros antigos)
        let legacyCombos = [];
        try {
            const res = await supabaseClient.from('spa_combos').select('*');
            if (res.data) legacyCombos = res.data.filter(c => c.active !== false);
        } catch (e) {
            // Tabela pode não existir
        }

        // Filtrar serviços da categoria combos
        const comboServices = (allServices || []).filter(s => {
            const cat = String(s.category || '').toLowerCase().trim();
            return cat === 'combos' || cat === 'combo' || cat.includes('combo');
        });

        const totalItems = comboServices.length + legacyCombos.length;
        console.log('Combos fetched from DB:', { comboServices, legacyCombos, totalItems });

        if (totalItems === 0) {
            grid.innerHTML = '';
            if (empty) empty.style.display = 'block';
            return;
        }

        if (empty) empty.style.display = 'none';
        grid.innerHTML = '';

        const allCombos = [...comboServices, ...legacyCombos];

        allCombos.forEach(service => {
            const finalPrice = parseFloat(service.price || 0);
            const isFeatured = service.featured;
            const badgeHtml = service.badge ? `<div class="service-badge">${escHtml(service.badge)}</div>` : '';
            const detailsHtml = (service.details && Array.isArray(service.details) && service.details.length > 0)
                ? `<ul class="service-details">${service.details.map(d => `<li>${escHtml(d)}</li>`).join('')}</ul>` : '';
            const priceFormatted = finalPrice.toFixed(2);
            const serviceBodyId = `service-body-${service.id}`;

            const card = document.createElement('div');
            card.className = `service-card ${isFeatured ? 'service-card-featured' : ''}`;

            card.innerHTML = `
                <div class="service-header" role="button" tabindex="0" aria-expanded="false" aria-controls="${escHtml(serviceBodyId)}">
                    <img class="service-thumb" src="${escHtml(service.image_url)}" alt="${escHtml(service.name)}" loading="lazy">
                    <div class="${isFeatured ? 'service-info-wrap' : 'service-info'}">
                        ${badgeHtml}
                        <div class="service-info" style="${isFeatured ? 'padding:0;' : ''}">
                            <h3 class="service-name">${escHtml(service.name)}</h3>
                            <span class="service-duration">${escHtml(service.duration || '')}</span>
                        </div>
                    </div>
                    <span class="service-toggle">＋</span>
                </div>
                <div class="service-body" id="${escHtml(serviceBodyId)}" aria-hidden="true">
                    <img class="service-image" src="${escHtml(service.image_url)}" alt="${escHtml(service.name)}" loading="lazy">
                    <p class="service-description">${escHtml(service.description)}</p>
                    ${detailsHtml}
                    <p class="service-price-display">R$ ${escHtml(priceFormatted)}</p>
                    <div class="service-actions">
                        <button class="service-cta service-cta-buy"
                            data-service-id="${escHtml(service.id)}"
                            data-name="${escHtml(service.name)}"
                            data-price="${escHtml(String(finalPrice))}">
                            Comprar Agora
                        </button>
                        <a href="https://wa.me/${WHATSAPP_NUM}?text=${encodeURIComponent(`Olá! Gostaria de agendar: ${service.name} — ${service.duration || ''} — R$ ${priceFormatted}`)}"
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

        // Assegurar que os cards de combo sejam animados/visíveis e interativos
        if (typeof initAccordion === 'function') {
            initAccordion();
        }
        if (typeof initBuyButtons === 'function') {
            initBuyButtons();
        }
        if (typeof initAnimations === 'function') {
            initAnimations();
        }
    }

    // ===================================
    // Carregar Promoções da Semana
    // ===================================
    async function loadPromos() {
        if (!supabaseClient) return;

        const promosGrid  = document.getElementById('promos-grid');
        const promosEmpty = document.getElementById('promos-empty');
        const heroBanner  = document.getElementById('heroPromoBanner');
        const promosSection = document.getElementById('promocoes');

        if (!promosGrid) return;

        const { data: promos, error } = await fetchWeeklyPromotion(supabaseClient);

        if (error || !promos) {
            if (promosSection) promosSection.style.display = 'none';
            return;
        }

        const validPromos = (promos || []).filter(p => p.spa_services);

        if (validPromos.length === 0) {
            promosGrid.style.display  = 'none';
            if (promosEmpty) promosEmpty.style.display = 'block';
            if (promosSection) promosSection.style.display = 'none';
            return;
        }

        if (heroBanner) heroBanner.style.display = 'inline-flex';

        promosGrid.innerHTML = '';
        validPromos.forEach((promo, index) => {
            const svc         = promo.spa_services;
            const promoPrice  = parseFloat(promo.promo_price);
            const origPrice   = parseFloat(svc.price);
            const discount    = origPrice > promoPrice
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
                            data-category="${escHtml(svc.category || '')}"
                            data-promotion-id="${escHtml(promo.id)}">
                            Escolher experiência
                        </button>
                        <a href="https://wa.me/${WHATSAPP_NUM}?text=${encodeURIComponent(`Olá! Vi a promoção da semana e gostaria de agendar: ${svc.name} — R$ ${promoPrice.toFixed(2)}`)}"
                           class="promo-cta-whatsapp" target="_blank" rel="noopener">
                            WhatsApp
                        </a>
                    </div>
                </div>
            `;
            promosGrid.appendChild(card);
        });

        promosGrid.querySelectorAll('.promo-cta-buy').forEach(btn => {
            btn.addEventListener('click', () => {
                const serviceId = btn.getAttribute('data-service-id');
                const name = btn.getAttribute('data-name');
                const price = parseFloat(btn.getAttribute('data-promo-price'));
                openCheckoutModal(serviceId, name, price, btn.getAttribute('data-promotion-id'));
            });
        });

        if (typeof initAnimations === 'function') {
            initAnimations();
        }
    }

    // Acordeão dos Serviços
    function initAccordion() {
        // Accordion clicks are delegated below for dynamically rendered cards.
    }

    document.addEventListener('click', event => {
        const header = event.target.closest('.service-header');
        if (!header) return;

        const card = header.closest('.service-card');
        if (!card) return;

        const isOpen = card.classList.contains('active');
        const parent = card.parentElement;
        if (parent) {
            parent.querySelectorAll('.service-card.active').forEach(activeCard => {
                if (activeCard !== card) {
                    activeCard.classList.remove('active');
                    activeCard.querySelector('.service-header')?.setAttribute('aria-expanded', 'false');
                    activeCard.querySelector('.service-body')?.setAttribute('aria-hidden', 'true');
                }
            });
        }
        card.classList.toggle('active', !isOpen);
        header.setAttribute('aria-expanded', String(!isOpen));
        card.querySelector('.service-body')?.setAttribute('aria-hidden', String(isOpen));
    }, true);

    document.addEventListener('keydown', event => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        const header = event.target.closest('.service-header');
        if (!header) return;

        event.preventDefault();
        header.click();
    });

    // Animações de entrada
    function initAnimations() {
        const opts = { threshold: 0.1, rootMargin: '0px 0px -50px 0px' };
        const fadeObs = new IntersectionObserver((entries) => {
            entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); fadeObs.unobserve(e.target); } });
        }, opts);
        document.querySelectorAll('.service-card:not(.visible), .promo-card:not(.visible)').forEach(c => fadeObs.observe(c));
    }

    // Botões de Compra
    function initBuyButtons() {
        // Click handling is delegated below so dynamically loaded cards work too.
    }

    // Checkout Modal
    const checkoutModal      = document.getElementById('checkoutModal');
    const checkoutModalClose = document.getElementById('closeModalBtn') || document.getElementById('checkoutModalClose');
    const checkoutForm       = document.getElementById('checkoutForm');
    const checkoutSubmitBtn  = document.getElementById('confirmPurchaseBtn') || document.getElementById('checkoutSubmitBtn');

    function openCheckoutModal(serviceId, serviceName, servicePrice, promotionId = null, voucher = null) {
        pendingOrder = { serviceId, serviceName, servicePrice, promotionId, voucher };
        const summary = document.getElementById('voucherCheckoutSummary');
        summary.hidden = false;
        summary.replaceChildren();
        const text = document.createElement('p');
        const edit = document.createElement('button');
        edit.type = 'button';
        edit.className = 'privacy-link';
        if (voucher) {
            text.textContent = `Presente para ${voucher.recipient}, de ${voucher.sender}. Validade: 90 dias após a confirmação. Informe abaixo os dados do comprador.`;
            edit.textContent = 'Voltar à personalização';
        } else {
            text.textContent = 'Seu voucher será emitido no nome informado abaixo e terá validade de 90 dias após a confirmação do pagamento.';
            edit.textContent = 'Personalizar para presente';
        }
        edit.addEventListener('click', () => { closeCheckoutModal({restoreFocus:false}); voucherBuilder.open(serviceId, promotionId, servicePrice); });
        summary.append(text, edit);
        const nameEl  = document.getElementById('modalServiceName') || document.getElementById('checkoutServiceName');
        const priceEl = document.getElementById('modalServicePrice') || document.getElementById('checkoutServicePrice');

        if (nameEl)  nameEl.textContent  = serviceName;
        if (priceEl) priceEl.textContent = `R$ ${servicePrice.toFixed(2)}`;
        lastFocusedElement = document.activeElement;
        if (checkoutModal) {
            checkoutModal.style.display = 'flex';
            checkoutModal.setAttribute('aria-hidden', 'false');
        }
        updatePageScroll();
        requestAnimationFrame(() => document.getElementById('customerName')?.focus({ preventScroll: true }));
    }

    document.addEventListener('click', event => {
        const buyButton = event.target.closest('.service-cta-buy, .promo-cta-buy');
        if (!buyButton) return;

        const serviceId = buyButton.getAttribute('data-service-id');
        const serviceName = buyButton.getAttribute('data-name');
        const rawPrice = buyButton.getAttribute('data-promo-price') || buyButton.getAttribute('data-price');
        const servicePrice = Number.parseFloat(rawPrice);

        if (!serviceId || !serviceName || !Number.isFinite(servicePrice)) {
            console.error('Invalid checkout data.');
            return;
        }

        event.preventDefault();
        event.stopPropagation();
        if (buyButton.dataset.category === 'voucher' || buyButton.closest('#voucher-grid')) {
            voucherBuilder.open(serviceId, buyButton.getAttribute('data-promotion-id'), servicePrice);
            return;
        }
        openCheckoutModal(serviceId, serviceName, servicePrice, buyButton.getAttribute('data-promotion-id'));
    }, true);

    function closeCheckoutModal({ restoreFocus = true } = {}) {
        if (checkoutModal) {
            checkoutModal.style.display = 'none';
            checkoutModal.setAttribute('aria-hidden', 'true');
        }
        updatePageScroll();
        if (checkoutForm) checkoutForm.reset();
        pendingOrder = null;
        if (restoreFocus && lastFocusedElement instanceof HTMLElement) {
            lastFocusedElement.focus();
        }
    }

    if (checkoutModalClose) checkoutModalClose.addEventListener('click', closeCheckoutModal);

    document.addEventListener('keydown', event => {
        const activeModal = [privacyModal, checkoutModal, aboutModal].find(isModalOpen);

        if (event.key === 'Tab' && activeModal) {
            const focusable = [...activeModal.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])')]
                .filter(element => element.getClientRects().length > 0);
            if (focusable.length === 0) return;

            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
            return;
        }

        if (event.key !== 'Escape') return;
        if (isModalOpen(privacyModal)) {
            closePrivacyModal();
        } else if (isModalOpen(checkoutModal)) {
            closeCheckoutModal();
        } else if (isModalOpen(aboutModal)) {
            closeAboutModal();
        } else {
            closeDropup();
        }
    });

    if (checkoutForm) {
        checkoutForm.addEventListener('submit', async e => {
            e.preventDefault();
            if (!pendingOrder) return;

            const nameInput  = document.getElementById('customerName');
            const emailInput = document.getElementById('customerEmail');
            const phoneInput = document.getElementById('customerPhone');

            const customerName  = nameInput ? nameInput.value.trim() : '';
            const customerEmail = emailInput ? emailInput.value.trim() : '';
            const customerPhone = phoneInput ? phoneInput.value.trim() : '';

            if (!customerName || !customerEmail || !customerPhone) {
                alert('Por favor, preencha seu nome, e-mail e WhatsApp.');
                return;
            }

            if (checkoutSubmitBtn) {
                checkoutSubmitBtn.disabled = true;
                checkoutSubmitBtn.textContent = 'Gerando Pagamento...';
            }

            try {
                // Tenta via API Server-side
                const res = await fetch(API_ENDPOINT, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        service_id: pendingOrder.serviceId,
                        promotion_id: pendingOrder.promotionId,
                        customer_name: customerName,
                        customer_email: customerEmail,
                        customer_phone: customerPhone,
                        voucher: pendingOrder.voucher
                    })
                });
                const result = await res.json().catch(() => ({}));
                if (result.ok && result.checkout_url) {
                    if (result.voucher_url) {
                        try { localStorage.setItem('capimLastVoucher', result.voucher_url); } catch { /* Private browsing can disable storage. */ }
                    }
                    window.location.href = result.checkout_url;
                    return;
                }
                throw new Error(result.error || 'Não foi possível iniciar o pagamento.');
            } catch (err) {
                console.error('Erro ao iniciar pagamento:', err);
                alert(err.message || 'Não foi possível iniciar o pagamento agora. Tente novamente em alguns minutos.');
            } finally {
                if (checkoutSubmitBtn) {
                    checkoutSubmitBtn.disabled = false;
                    checkoutSubmitBtn.textContent = 'Ir para Pagamento';
                }
            }
        });
    }

    // Inicialização
    voucherBuilder = initVoucherBuilder({getServices:getCatalogServices, checkout:openCheckoutModal, scrollChanged:updatePageScroll});
    try {
        const saved = localStorage.getItem('capimLastVoucher');
        if (saved && saved.startsWith(`${window.location.origin}/voucher.html?`)) {
            const link = document.createElement('a'); link.href = saved; link.className = 'gift-secondary'; link.textContent = 'Acompanhar meu último voucher';
            document.querySelector('.voucher-intro').append(link);
        }
    } catch { /* Storage is optional. */ }
    async function openExperienceFromUrl() {
        const serviceId = urlParams.get('experiencia');
        if (!serviceId) return;
        const gift = urlParams.get('presente') === '1';
        const unavailable = () => window.alert('Esta experiência não está disponível pelo link. Consulte as opções do catálogo.');
        if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(serviceId)) {
            unavailable();
            return;
        }

        try {
            const { data: services, error } = await getCatalogServices();
            const service = services?.find(item => item.id === serviceId.toLowerCase());
            if (error || !service || !(Number(service.price) > 0)) {
                unavailable();
                return;
            }
            // Resolve the current offer from the catalog, never from the address.
            const { data: offers } = await fetchWeeklyPromotion(supabaseClient);
            const offer = offers?.find(item => item.spa_services?.id === service.id
                && Number(item.promo_price) > 0 && Number(item.promo_price) < Number(service.price));
            const price = Number(offer?.promo_price ?? service.price);
            if (gift) {
                await voucherBuilder.open(service.id, offer?.id ?? null, price);
            } else {
                openCheckoutModal(service.id, service.name, price, offer?.id ?? null);
            }
        } catch {
            unavailable();
        }
    }

    void openExperienceFromUrl();

    loadDynamicServices();
    loadPrebuiltCombos();
    loadPromos();
});
