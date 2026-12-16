// The database owns the draw, the week boundary and the price for every visitor.
export async function fetchWeeklyPromotion(client) {
    const { data, error } = await client.rpc('capim_weekly_promotion');
    return { data: data ? [data] : [], error };
}

export function promotionPeriod(promo) {
    const format = value => new Intl.DateTimeFormat('pt-BR', {
        timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit'
    }).format(new Date(value));
    return `${format(promo.starts_at)} a ${format(new Date(Date.parse(promo.ends_at) - 1))}`;
}

export async function renderWeeklyPromotionAdmin(client, list, escape) {
    if (!list) return;
    list.textContent = 'Carregando promoção da semana...';
    const { data, error } = await fetchWeeklyPromotion(client);
    if (error) {
        list.textContent = 'Não foi possível carregar a promoção. Tente atualizar novamente.';
        return;
    }
    const promo = data[0];
    if (!promo) {
        list.textContent = 'Nenhuma terapia elegível no catálogo. Cadastre uma massagem, terapia para pernas e pés ou Scalp Therapy com preço válido.';
        return;
    }
    list.innerHTML = `<div class="service-list-item">
        <div class="service-list-info">
            <div class="service-list-name">${escape(promo.spa_services.name)} <span class="badge-pill">10% OFF</span></div>
            <p class="service-list-meta">De R$ ${Number(promo.spa_services.price).toFixed(2)} por <strong>R$ ${Number(promo.promo_price).toFixed(2)}</strong></p>
            <p class="service-list-meta">Semana de ${escape(promotionPeriod(promo))}. Troca na segunda-feira, às 00h (Brasília).</p>
        </div>
    </div>`;
}
