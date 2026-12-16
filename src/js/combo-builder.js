// ===================================
// Combo Builder — Monte Seu Ritual
// ===================================

import { CONFIG, escHtml } from './config.js';
import { getSupabase } from './supabase-client.js';
import { openModal } from './checkout.js';

const comboState = {
    wizardAnswers: {},
    selectedServices: [],
    allServices: [],
    currentTotal: 0,
    currentDiscount: 0,
    maxItems: 3,
    isPrebuilt: false,
    prebuiltName: ''
};

export async function initComboBuilder() {
    const supabaseClient = getSupabase();
    if (!supabaseClient) return;

    initComboTabs();
    loadPrebuiltCombos();

    // Carregar todos os serviços para o builder
    const { data: services, error } = await supabaseClient
        .from('spa_services')
        .select('id, category, name, duration, price, description, details, image_url')
        .neq('category', 'voucher');

    if (!error && services) {
        comboState.allServices = services;
    }
}

function initComboTabs() {
    document.querySelectorAll('.combo-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            const target = tab.dataset.tab;
            document.querySelectorAll('.combo-tab').forEach(t => {
                t.classList.remove('combo-tab-active');
                t.setAttribute('aria-selected', 'false');
            });
            tab.classList.add('combo-tab-active');
            tab.setAttribute('aria-selected', 'true');
            document.querySelectorAll('.combo-tab-content').forEach(c => c.style.display = 'none');
            
            const panel = document.getElementById(`combo-${target}`);
            if (panel) panel.style.display = 'block';

            if (target === 'builder') {
                const wizard = document.getElementById('comboWizard');
                if (wizard && !wizard.querySelector('.combo-wizard-inner')) {
                    renderWizardStep(0);
                }
            }
        });
    });
}

async function loadPrebuiltCombos() {
    const supabaseClient = getSupabase();
    const container = document.getElementById('comboPresetsGrid');
    if (!container || !supabaseClient) return;

    const { data: combos, error } = await supabaseClient
        .from('spa_combos')
        .select('*')
        .eq('active', true)
        .order('created_at', { ascending: false });

    if (error || !combos || combos.length === 0) {
        container.innerHTML = '<p style="text-align:center; color:rgba(255,255,255,0.4); padding:40px;">Combos em breve.</p>';
        return;
    }

    // Carregar terapias para resolver os nomes dos serviços nos combos
    const { data: services } = await supabaseClient
        .from('spa_services')
        .select('id, name, duration, price');

    const serviceMap = {};
    (services || []).forEach(s => serviceMap[s.id] = s);

    container.innerHTML = '';
    combos.forEach(combo => {
        const comboServices = (combo.service_ids || []).map(id => serviceMap[id]).filter(Boolean);
        const subtotal = comboServices.reduce((sum, s) => sum + parseFloat(s.price), 0);
        const discountPercent = combo.discount_percent ?? 15;
        const finalPrice = subtotal * (1 - discountPercent / 100);

        const card = document.createElement('div');
        card.className = 'combo-preset-card';
        card.innerHTML = `
            ${combo.badge ? `<div class="combo-preset-badge">${escHtml(combo.badge)}</div>` : ''}
            <h3 class="combo-preset-title">${escHtml(combo.name)}</h3>
            <p class="combo-preset-description">${escHtml(combo.description || '')}</p>
            <div class="combo-preset-services">
                ${comboServices.map(s => `<span class="combo-preset-chip">⏱ ${escHtml(s.duration)} &middot; ${escHtml(s.name)}</span>`).join('')}
            </div>
            <div class="combo-preset-price-wrap">
                <span class="combo-preset-price-old">R$ ${subtotal.toFixed(2)}</span>
                <span class="combo-preset-price-new">R$ ${finalPrice.toFixed(2)}</span>
                <span class="combo-preset-discount">-${discountPercent}% OFF</span>
            </div>
            <button class="combo-preset-buy-btn" data-combo-id="${escHtml(combo.id)}">
                Comprar Combo
            </button>
        `;

        card.querySelector('.combo-preset-buy-btn').addEventListener('click', () => {
            openModal({
                comboItems: comboServices,
                serviceName: combo.name,
                servicePrice: finalPrice
            });
        });

        container.appendChild(card);
    });
}

function renderWizardStep(stepIndex) {
    const wizard = document.getElementById('comboWizard');
    if (!wizard) return;

    wizard.innerHTML = `
        <div class="combo-wizard-inner visible">
            <h3 class="combo-wizard-question">🌿 Como você deseja se sentir hoje?</h3>
            <div class="combo-wizard-options">
                <button class="combo-wizard-opt" data-value="relax">Relaxar profundamente</button>
                <button class="combo-wizard-opt" data-value="tension">Aliviar tensão acumulada</button>
                <button class="combo-wizard-opt" data-value="energy">Renovar energias</button>
                <button class="combo-wizard-opt" data-value="all">Experiência completa</button>
            </div>
        </div>
    `;

    wizard.querySelectorAll('.combo-wizard-opt').forEach(btn => {
        btn.addEventListener('click', () => {
            renderServicesSelection();
        });
    });
}

function renderServicesSelection() {
    const wizard = document.getElementById('comboWizard');
    if (!wizard) return;

    const servicesHtml = comboState.allServices.map(s => `
        <div class="builder-service-item" data-id="${s.id}">
            <div class="builder-service-name">${escHtml(s.name)}</div>
            <div class="builder-service-meta">${escHtml(s.duration)} &middot; R$ ${parseFloat(s.price).toFixed(2)}</div>
            <button class="builder-add-btn">Adicionar</button>
        </div>
    `).join('');

    wizard.innerHTML = `
        <div class="combo-builder-selection">
            <h4 style="color: var(--color-light-bg); margin-bottom: 15px;">Selecione até 3 terapias para o seu ritual:</h4>
            <div class="builder-services-list" style="display: grid; gap: 10px; max-height: 400px; overflow-y: auto;">
                ${servicesHtml}
            </div>
            <div class="builder-summary" style="margin-top: 20px; padding: 15px; background: rgba(255,255,255,0.03); border-radius: 8px;">
                <p id="builderTotalText" style="color: white; font-weight: 600;">Total: R$ 0.00</p>
                <button id="builderCheckoutBtn" class="service-cta service-cta-buy" style="margin-top: 10px; width: 100%; display: none;">
                    Comprar Ritual Personalizado
                </button>
            </div>
        </div>
    `;

    const addedIds = new Set();

    wizard.querySelectorAll('.builder-service-item').forEach(item => {
        const btn = item.querySelector('.builder-add-btn');
        const id = item.dataset.id;
        const service = comboState.allServices.find(s => s.id === id);

        btn.addEventListener('click', () => {
            if (addedIds.has(id)) {
                addedIds.delete(id);
                btn.textContent = 'Adicionar';
                item.style.borderColor = '';
            } else {
                if (addedIds.size >= 3) {
                    alert('Você pode selecionar no máximo 3 terapias por ritual.');
                    return;
                }
                addedIds.add(id);
                btn.textContent = 'Remover';
                item.style.borderColor = 'var(--color-light-bg)';
            }
            updateSummary(Array.from(addedIds));
        });
    });

    function updateSummary(selectedIds) {
        const selected = comboState.allServices.filter(s => selectedIds.includes(s.id));
        const subtotal = selected.reduce((sum, s) => sum + parseFloat(s.price), 0);
        const discount = selected.length >= 2 ? 0.15 : 0;
        const total = subtotal * (1 - discount);

        const totalText = document.getElementById('builderTotalText');
        const checkoutBtn = document.getElementById('builderCheckoutBtn');

        if (totalText) {
            totalText.textContent = `Total (${selected.length} terapias): R$ ${total.toFixed(2)} ${discount > 0 ? '(-15% OFF)' : ''}`;
        }

        if (checkoutBtn) {
            checkoutBtn.style.display = selected.length > 0 ? 'block' : 'none';
            checkoutBtn.onclick = () => {
                openModal({
                    comboItems: selected,
                    serviceName: 'Combo Ritual Personalizado',
                    servicePrice: total
                });
            };
        }
    }
}
