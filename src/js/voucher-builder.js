import { renderVoucherCard, VOUCHER_MODELS, VOUCHER_DESIGNS } from './voucher-card.js';
import '/src/css/voucher.css';

export function initVoucherBuilder({ getServices, checkout, scrollChanged }) {
    const modal = document.getElementById('voucherBuilderModal');
    const form = document.getElementById('voucherBuilderForm');
    const experience = document.getElementById('giftExperience');
    const recipient = document.getElementById('giftRecipient');
    const sender = document.getElementById('giftSender');
    const message = document.getElementById('giftMessage');
    const preview = document.getElementById('giftPreview');
    const error = document.getElementById('giftError');
    const reviewButton = document.getElementById('giftReviewButton');
    const photoOptions = modal.querySelector('.gift-model-options');
    photoOptions.replaceChildren();
    Object.entries(VOUCHER_DESIGNS).forEach(([key, photo], index) => {
        const label = document.createElement('label');
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = 'giftTemplate';
        input.value = key;
        input.checked = index === 0;
        const swatch = document.createElement('span');
        swatch.className = 'gift-swatch';
        const image = document.createElement('img');
        image.src = photo.src;
        image.alt = '';
        image.loading = 'lazy';
        swatch.append(image);
        const description = document.createElement('span');
        const name = document.createElement('span');
        name.className = 'gift-design-name'; name.textContent = photo.name;
        const detail = document.createElement('span');
        detail.className = 'gift-design-description'; detail.textContent = photo.description;
        description.append(name, detail);
        label.append(input, swatch, description);
        photoOptions.append(label);
    });
    let services = [], template = 'botanical', step = 0, returnFocus = null, promotionId = null;
    const selected = () => services.find(service => service.id === experience.value);
    const gift = () => ({ template, recipient: recipient.value.trim(), sender: sender.value.trim(), message: message.value.trim(), service_name: selected()?.name || '' });
    function refresh() {
        renderVoucherCard(preview, gift());
        document.getElementById('giftMessageCount').textContent = `${message.value.length}/240`;
        const price = Number(selected()?.price || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
        document.getElementById('giftPrice').textContent = price;
    }
    function showStep(value, focus = true) {
        step = value;
        error.textContent = '';
        document.getElementById('giftFields').hidden = step === 2;
        document.getElementById('giftStyleFields').hidden = step !== 0;
        document.getElementById('giftPersonalFields').hidden = step !== 1;
        document.getElementById('giftReviewSummary').hidden = step !== 2;
        document.getElementById('giftEditButton').hidden = step === 0;
        ['giftStepStyle', 'giftStepPersonalize', 'giftStepReview'].forEach((id, index) => document.getElementById(id).setAttribute('aria-current', step === index ? 'step' : 'false'));
        reviewButton.textContent = ['Personalizar mensagem', 'Revisar presente', 'Ir para pagamento'][step];
        if (step === 2) {
            const summary = document.getElementById('giftSummaryText');
            summary.replaceChildren();
            [['Experiência', selected()?.name], ['Para', recipient.value.trim()], ['De', sender.value.trim()], ['Estilo', VOUCHER_MODELS[template]], ['Mensagem', message.value.trim() || 'Porque algumas pessoas merecem mais do que um presente… merecem sentir-se cuidadas.']].forEach(([label, value]) => {
                const row = document.createElement('div'), term = document.createElement('dt'), detail = document.createElement('dd');
                term.textContent = label; detail.textContent = value; row.append(term, detail); summary.append(row);
            });
        }
        if (focus) {
            const target = step === 2 ? document.getElementById('giftReviewSummary') : document.querySelector(step === 0 ? '#giftStyleFields h3' : '#giftPersonalFields h3');
            target.focus({ preventScroll: true });
            modal.scrollTo({ top: 0 });
        }
    }
    function close({ restoreFocus = true } = {}) {
        modal.hidden = true;
        scrollChanged();
        if (restoreFocus) returnFocus?.focus();
    }
    async function open(serviceId = null, promo = null, promoPrice = null) {
        const preferredServiceId = serviceId || experience.value;
        returnFocus = document.activeElement;
        modal.hidden = false;
        scrollChanged();
        error.textContent = '';
        reviewButton.disabled = true;
        experience.replaceChildren(new Option('Carregando experiências…', ''));
        document.getElementById('giftPrice').textContent = 'Carregando…';
        showStep(0, false);
        modal.scrollTop = 0;
        document.getElementById('giftBuilderClose').focus();
        try {
            const result = await getServices();
            if (result.error) throw result.error;
            services = (result.data || []).filter(service => Number(service.price) > 0).map(service => ({...service, catalogPrice:Number(service.price)}));
            const promoted = services.find(service => service.id === serviceId);
            if (promo && promoted && Number.isFinite(promoPrice) && promoPrice > 0 && promoPrice < promoted.catalogPrice) promoted.price = promoPrice;
            experience.replaceChildren(...services.map(service => new Option(`${service.name} — ${Number(service.price).toLocaleString('pt-BR', {style:'currency',currency:'BRL'})}`, service.id)));
            if (services.some(service => service.id === preferredServiceId)) experience.value = preferredServiceId;
            promotionId = promo;
            if (!services.length) throw new Error('Nenhuma experiência disponível.');
            reviewButton.disabled = false;
            refresh();
            if (!modal.hidden) experience.focus({ preventScroll: true });
        } catch {
            document.getElementById('giftPrice').textContent = '';
            error.textContent = 'Não foi possível carregar as experiências. Feche e tente novamente ou fale com o spa pelo WhatsApp.';
        }
    }
    [recipient, sender, message].forEach(input => input.addEventListener('input', refresh));
    experience.addEventListener('change', () => {
        promotionId = null;
        services.forEach(service => { service.price = service.catalogPrice; });
        [...experience.options].forEach(option => {
            const service = services.find(service => service.id === option.value);
            if (service) option.textContent = `${service.name} — ${Number(service.price).toLocaleString('pt-BR', {style:'currency',currency:'BRL'})}`;
        });
        refresh();
    });
    modal.querySelectorAll('[name="giftTemplate"]').forEach(input => input.addEventListener('change', () => { template = input.value; refresh(); }));
    modal.querySelectorAll('[data-gift-message]').forEach(button => button.addEventListener('click', () => { message.value = button.dataset.giftMessage; refresh(); }));
    document.getElementById('giftBuilderClose').addEventListener('click', () => close());
    document.getElementById('giftEditButton').addEventListener('click', () => showStep(Math.max(0, step - 1)));
    document.getElementById('giftViewPreview').addEventListener('click', () => { const area = document.getElementById('giftPreviewArea'); area.focus({preventScroll:true}); area.scrollIntoView({block:'start'}); });
    document.getElementById('giftReturnToForm').addEventListener('click', () => showStep(step));
    modal.addEventListener('keydown', event => {
        if (event.key === 'Escape') { event.stopPropagation(); close(); }
        if (event.key !== 'Tab') return;
        const focusable = [...modal.querySelectorAll('a[href], button:not([disabled]), input, textarea, select, [tabindex="0"]')].filter(el => el.getClientRects().length);
        const first = focusable[0], last = focusable.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    });
    form.addEventListener('submit', event => {
        event.preventDefault();
        if (!selected()) return;
        if (step === 0) { showStep(1); return; }
        if (!recipient.value.trim() || !sender.value.trim()) {
            error.textContent = 'Preencha o nome de quem recebe e de quem presenteia.';
            (recipient.value.trim() ? sender : recipient).focus(); return;
        }
        error.textContent = '';
        if (step === 1) { showStep(2); return; }
        const service = selected();
        close({ restoreFocus: false });
        checkout(service.id, service.name, Number(service.price), promotionId, gift());
    });
    document.getElementById('personalizeVoucherBtn').addEventListener('click', () => open());
    return { open, close, isOpen: () => !modal.hidden };
}
