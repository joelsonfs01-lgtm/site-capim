export interface CheckoutAlert {
  kind: 'pending' | 'paid'; id: string; customer_name: string;
  customer_phone: string; customer_email: string; service_name: string;
  price: number; first_at: string; last_at: string; attempt_count: number;
  claim_token: string; instance: string; recipient: string;
}

export function checkoutAlertText(job: CheckoutAlert): string {
  const amount = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(job.price);
  const time = new Date(job.last_at).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
  return [
    job.kind === 'paid' ? '✅ Venda confirmada pelo site — Capim Cidreira' : '⚠️ Compra com pagamento ainda não confirmado — Capim Cidreira',
    `Cliente: ${job.customer_name}`, `Serviço: ${job.service_name}`, `Valor: ${amount}`,
    `Telefone: ${job.customer_phone || 'Não informado'}`, `E-mail: ${job.customer_email || 'Não informado'}`,
    job.kind === 'paid' ? `Confirmação: ${time}` : `Tentativas: ${job.attempt_count} · Última: ${time}`,
    ...(job.kind === 'pending' ? ['Já passaram 15 minutos desde a última tentativa.', 'Confira a InfinitePay antes de entrar em contato: a confirmação pode estar atrasada.'] : []),
    'Veja os detalhes no painel do site ou no Seu Dia do RotiLeve.',
  ].join('\n');
}

export async function dispatchCheckoutAlerts(admin: any, config: { url: string; key: string }, send: typeof fetch = fetch) {
  const rpc = async (name: string, args = {}) => {
    const { data, error } = await admin.rpc(name, args);
    if (error) throw new Error('checkout_alert_database_error');
    return data;
  };
  let sent = 0;
  // Keep the execution below the scheduler deadline, even on provider timeouts.
  for (let i = 0; i < 3; i++) {
    const job: CheckoutAlert | null = await rpc('capim_claim_checkout_alert');
    if (!job) break;
    const identity = { p_kind: job.kind, p_id: job.id, p_token: job.claim_token };
    const due = await rpc('capim_checkout_alert_still_due', { ...identity, p_last_at: job.last_at });
    let outcome = 'skipped';
    let messageId: string | null = null;
    if (due) {
      outcome = 'uncertain';
      try {
        const response = await send(`${config.url.replace(/\/+$/, '')}/message/sendText/${encodeURIComponent(job.instance)}`, {
          method: 'POST', headers: { apikey: config.key, 'Content-Type': 'application/json' },
          body: JSON.stringify({ number: job.recipient, text: checkoutAlertText(job) }),
          signal: AbortSignal.timeout(10000),
        });
        if (response.ok) {
          const payload = await response.json();
          const id = payload?.key?.id || payload?.messageId || payload?.id;
          if (typeof id === 'string' && id) { messageId = id; outcome = 'sent'; }
        } else if (response.status >= 400 && response.status < 500 && response.status !== 408) outcome = 'rejected';
      } catch { /* A timeout may follow acceptance. Never automatically duplicate. */ }
    }
    if (!await rpc('capim_finish_checkout_alert', { ...identity, p_outcome: outcome, p_message_id: messageId })) {
      throw new Error('checkout_alert_acknowledgement_failed');
    }
    if (outcome === 'sent') sent++;
  }
  return { sent };
}
