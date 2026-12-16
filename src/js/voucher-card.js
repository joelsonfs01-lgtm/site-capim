export const VOUCHER_DESIGNS = {
    botanical: { name: 'Essência natural', description: 'Folhas, água e delicadeza', src: '/vouchers/art-botanical.webp' },
    candles: { name: 'Luz & aconchego', description: 'Velas e tons acolhedores', src: '/vouchers/art-candles.webp' },
    couple: { name: 'Um momento a dois', description: 'Cuidado para compartilhar', src: '/vouchers/art-couple.webp' }
};
// Keep previously purchased vouchers readable after the design refresh.
const legacyDesigns = { gold: 'botanical', celebration: 'candles', affection: 'botanical', foot_therapy: 'botanical' };
export const VOUCHER_MODELS = Object.fromEntries(Object.entries(VOUCHER_DESIGNS).map(([key, design]) => [key, design.name]));

export function renderVoucherCard(container, gift, { preview = true, code = '', expiresAt = '' } = {}) {
    const template = Object.hasOwn(VOUCHER_DESIGNS, gift.template) ? gift.template : legacyDesigns[gift.template] || 'botanical';
    const design = VOUCHER_DESIGNS[template];
    container.className = `gift-card gift-card--${template}`;
    if ((gift.recipient || '').length > 45 || (gift.sender || '').length > 45 || (gift.message || '').length > 140 || (gift.service_name || '').length > 55) container.classList.add('gift-card--long');
    if ((gift.recipient || '').length > 60 || (gift.sender || '').length > 60 || (gift.message || '').length > 200 || /\S{35}/.test(`${gift.recipient || ''} ${gift.sender || ''} ${gift.message || ''}`)) container.classList.add('gift-card--dense');
    container.innerHTML = `<img class="gift-card-paper" src="/vouchers/botanical-stationery.webp" alt="" aria-hidden="true">
        <header class="gift-card-heading"><img class="gift-card-logo" src="/logo.png" alt="Capim-Cidreira Spa Terapêutico"><h3>Voucher <em>Especial</em></h3></header>
        <img class="gift-card-seal" src="/vouchers/gold-seal.webp" alt="Selo Capim-Cidreira Spa Terapêutico">
        <div class="gift-card-content"><p class="gift-card-recipient"></p>
        <div class="gift-card-rule" aria-hidden="true"><span>♡</span></div>
        <p class="gift-card-sender">Um presente de <strong></strong></p>
        <p class="gift-card-intro">Um momento de cuidado e bem-estar para você viver.</p>
        <h4 class="gift-card-experience"></h4><p class="gift-card-message"></p>
        <p class="gift-card-welcome">Será um prazer receber você.<br>Com carinho, Capim-Cidreira Spa.</p>
        </div><figure class="gift-card-photo"><img alt="" aria-hidden="true" decoding="async"></figure>
        <div class="gift-card-footer"><div><span class="gift-card-validity"></span><span>Uso único · Agendamento prévio</span></div><div><span>Agende seu momento: (34) 99808-0654</span><span>@capimcidreira_spaterapeutico</span></div><span class="gift-card-code"></span></div>`;
    container.querySelector('.gift-card-photo img').src = design.src;
    const set = (selector, text) => { container.querySelector(selector).textContent = text; };
    set('.gift-card-recipient', gift.recipient || 'Para alguém especial');
    set('.gift-card-experience', gift.service_name || 'Sua experiência no spa');
    if (gift.kind === 'personal') {
        container.querySelector('.gift-card-sender').remove();
        container.querySelector('.gift-card-message').remove();
    } else {
        set('.gift-card-sender strong', gift.sender || 'quem ama cuidar de você');
        set('.gift-card-message', gift.message || 'Porque algumas pessoas merecem mais do que um presente… merecem sentir-se cuidadas.');
    }
    set('.gift-card-validity', expiresAt ? `Válido até ${new Date(expiresAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' })}` : 'Validade: 90 dias após a confirmação do pagamento');
    set('.gift-card-code', preview ? 'PRÉVIA · O voucher será emitido após a confirmação do pagamento' : `Código do voucher: ${code}`);
}
