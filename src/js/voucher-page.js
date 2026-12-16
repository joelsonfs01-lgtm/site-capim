import { renderVoucherCard } from './voucher-card.js';
import '/src/css/voucher.css';

const orderId = new URLSearchParams(location.search).get('order_id');
const token = new URLSearchParams(location.hash.slice(1)).get('token');
const status = document.getElementById('voucherStatus');
const card = document.getElementById('issuedVoucher');
const retry = document.getElementById('voucherRetry');
const actionStatus = document.getElementById('voucherActionStatus');
let timer = null, attempts = 0, busy = false;
const shareUrl = `${location.origin}/voucher.html?order_id=${encodeURIComponent(orderId || '')}#token=${encodeURIComponent(token || '')}`;
async function check() {
    if (busy) return;
    clearTimeout(timer);
    if (!/^[a-f0-9-]{36}$/i.test(orderId || '') || !/^[a-f0-9]{64}$/.test(token || '')) {
        status.textContent = 'Este link está incompleto. Abra o link recebido ao finalizar a compra ou entre em contato com o spa.';
        retry.hidden = true; return;
    }
    busy = true; retry.disabled = true;
    try {
        const response = await fetch('/api/voucher-status.php', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({order_id:orderId, token})});
        const result = await response.json();
        if (!response.ok || !result.ok) throw new Error(result.error || 'Não foi possível consultar o pedido.');
        if (result.status === 'pending') {
            status.textContent = 'Aguardando a confirmação do pagamento pela InfinitePay. Seu voucher aparecerá aqui assim que o pagamento for confirmado. Você pode voltar a este link mais tarde.';
            if (++attempts < 24) timer = setTimeout(check, 5000);
            return;
        }
        const isPersonal = result.voucher.kind === 'personal';
        document.getElementById('voucherPageTitle').textContent = result.status === 'available' && !isPersonal ? 'Um presente para você' : 'Seu voucher';
        status.textContent = result.status === 'redeemed' ? 'Este voucher já foi utilizado.' : result.status === 'expired' ? 'A validade deste voucher terminou. Fale com o spa para esclarecer suas dúvidas.' : 'Um convite para desacelerar, respirar e receber cuidado. Seu voucher está confirmado e pronto para usar.';
        card.hidden = false;
        renderVoucherCard(card, result.voucher, {preview:false, code:result.code, expiresAt:result.expires_at});
        if (result.status !== 'available') {
            const mark = document.createElement('strong'); mark.className = 'gift-invalid-mark'; mark.textContent = result.status === 'redeemed' ? 'UTILIZADO' : 'VENCIDO'; card.append(mark);
        }
        retry.hidden = true;
        if (result.status === 'available') {
            document.getElementById('voucherUsage').hidden = false;
            ['voucherPrint','voucherShare','voucherCopy','voucherSchedule'].forEach(id => document.getElementById(id).hidden = false);
            if (isPersonal) document.getElementById('voucherShare').textContent = 'Compartilhar voucher';
            document.getElementById('voucherSchedule').href = `https://wa.me/5534998080654?text=${encodeURIComponent(`Olá! Recebi o voucher ${result.code} para ${result.voucher.service_name} e gostaria de agendar.`)}`;
        }
    } catch (error) { status.textContent = `${error.message} Use “Verificar novamente” ou fale com o spa.`; }
    finally { busy = false; retry.disabled = false; }
}
retry.addEventListener('click', () => { attempts = 0; check(); });
document.getElementById('voucherPrint').addEventListener('click', async () => {
    await document.fonts.ready;
    await Promise.allSettled([...card.querySelectorAll('img')].map(image => image.decode()));
    window.print();
});
document.getElementById('voucherCopy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(shareUrl); actionStatus.textContent = 'Link do voucher copiado.'; }
    catch { actionStatus.textContent = 'Copie o endereço desta página para compartilhar o voucher.'; }
});
document.getElementById('voucherShare').addEventListener('click', async () => {
    if (navigator.share) {
        try { await navigator.share({ title:'Voucher Capim-Cidreira Spa', url:shareUrl }); return; }
        catch (error) { if (error.name === 'AbortError') return; }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(`Voucher Capim-Cidreira Spa: ${shareUrl}`)}`, '_blank', 'noopener,noreferrer');
});
window.addEventListener('pagehide', () => clearTimeout(timer));
check();
