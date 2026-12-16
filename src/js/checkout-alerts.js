const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const time = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' });

export function createCheckoutAlerts(client, root) {
    let generation = 0;
    function clear() { generation++; root.replaceChildren(); root.hidden = true; }
    async function refresh() {
        const request = ++generation;
        try {
            const { data, error } = await client.rpc('capim_checkout_alerts');
            if (request !== generation) return;
            if (error) throw error;
            root.replaceChildren();
            root.hidden = !data?.length;
            if (!data?.length) return;
            const heading = document.createElement('h3'); heading.textContent = 'Compras aguardando confirmação';
            const note = document.createElement('p'); note.className = 'service-list-meta';
            note.textContent = 'Sem confirmação há pelo menos 15 minutos. Confira a InfinitePay antes de contatar o cliente.';
            root.append(heading, note);
            for (const row of data) {
                const card = document.createElement('div'); card.className = 'service-list-item';
                const content = document.createElement('div'); content.className = 'service-list-info';
                for (const [text, className] of [
                    [`${row.customer_name} · ${row.service_name}`, 'service-list-name'],
                    [`${money.format(row.price)} · ${row.attempt_count} tentativa(s) · Última: ${time.format(new Date(row.last_at))}`, 'service-list-meta'],
                    [`${row.customer_phone || ''} · ${row.customer_email || ''}`, 'service-list-meta'],
                ]) { const p = document.createElement('p'); p.className = className; p.textContent = text; content.append(p); }
                const button = document.createElement('button'); button.type = 'button'; button.className = 'btn btn-secondary';
                button.textContent = 'Marcar como visto';
                button.addEventListener('click', async () => {
                    button.disabled = true;
                    try {
                        const result = await client.rpc('capim_ack_checkout_alert', { p_id: row.id, p_last_at: row.last_at });
                        if (result.error) throw result.error;
                        await refresh();
                    } catch { button.disabled = false; button.textContent = 'Falha ao marcar — tentar novamente'; }
                });
                content.append(button); card.append(content); root.append(card);
            }
        } catch {
            if (request !== generation) return;
            root.hidden = false; root.replaceChildren();
            const message = document.createElement('p'); message.setAttribute('role', 'status');
            message.textContent = 'Não foi possível atualizar as tentativas de compra. Use Atualizar vendas para tentar novamente.';
            root.append(message);
        }
    }
    return { refresh, clear };
}
