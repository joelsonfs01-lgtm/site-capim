import { renderWeeklyPromotionAdmin } from '../weekly-promotion.js';
// ===================================
// Painel Administrativo — Script Principal
// Capim Cidreira Spa Terapêutico
// ===================================

import { CONFIG, escHtml } from '../config.js';
import { getSupabase } from '../supabase-client.js';

document.addEventListener('DOMContentLoaded', () => {
    const supabaseClient = getSupabase();
    if (!supabaseClient) return;

    // DOM Elements
    const loginOverlay = document.getElementById('loginOverlay');
    const loginForm = document.getElementById('loginForm');
    const adminPasswordInput = document.getElementById('adminPassword');
    const loginError = document.getElementById('loginError');
    const logoutBtn = document.getElementById('logoutBtn');

    const serviceForm = document.getElementById('serviceForm');
    const serviceId = document.getElementById('serviceId');
    const serviceCategory = document.getElementById('serviceCategory');
    const serviceName = document.getElementById('serviceName');
    const serviceDuration = document.getElementById('serviceDuration');
    const servicePrice = document.getElementById('servicePrice');
    const serviceDescription = document.getElementById('serviceDescription');
    const serviceDetails = document.getElementById('serviceDetails');
    const serviceImageUrl = document.getElementById('serviceImageUrl');
    const serviceFeatured = document.getElementById('serviceFeatured');
    const serviceBadge = document.getElementById('serviceBadge');

    const uploadArea = document.getElementById('uploadArea');
    const imageFile = document.getElementById('imageFile');
    const uploadText = document.getElementById('uploadText');
    const imagePreview = document.getElementById('imagePreview');

    const servicesList = document.getElementById('servicesList');
    const ordersList = document.getElementById('ordersList');
    const formTitle = document.getElementById('formTitle');
    const saveBtn = document.getElementById('saveBtn');
    const cancelBtn = document.getElementById('cancelBtn');

    // Tab buttons
    const sBtn = document.getElementById('tabServicesBtn');
    const pBtn = document.getElementById('tabPromosBtn');
    const cBtn = document.getElementById('tabCombosBtn');

    if (sBtn) sBtn.addEventListener('click', () => showTab('services'));
    if (pBtn) pBtn.addEventListener('click', () => showTab('promos'));
    if (cBtn) cBtn.addEventListener('click', () => showTab('combos'));

    // Session check via Supabase Auth
    supabaseClient.auth.getSession().then(({ data }) => {
        if (data.session) {
            if (loginOverlay) loginOverlay.style.display = 'none';
            loadServices();
            loadOrders();
        }
    });

    // Login Submit
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const loginBtn = document.getElementById('loginBtn');
            if (loginBtn) {
                loginBtn.disabled = true;
                loginBtn.textContent = 'Entrando...';
            }
            if (loginError) loginError.style.display = 'none';

            const email = document.getElementById('adminEmail')?.value;
            const password = adminPasswordInput?.value;

            const { error } = await supabaseClient.auth.signInWithPassword({ email, password });

            if (error) {
                if (loginError) loginError.style.display = 'block';
                if (loginBtn) {
                    loginBtn.disabled = false;
                    loginBtn.textContent = 'Entrar';
                }
            } else {
                if (loginOverlay) loginOverlay.style.display = 'none';
                loadServices();
                loadOrders();
            }
        });
    }

    // Logout
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            await supabaseClient.auth.signOut();
            window.location.reload();
        });
    }

    // Upload Image
    if (uploadArea && imageFile) {
        uploadArea.addEventListener('click', () => imageFile.click());

        imageFile.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = (evt) => {
                if (imagePreview) {
                    imagePreview.src = evt.target.result;
                    imagePreview.style.display = 'block';
                }
                if (uploadText) uploadText.style.display = 'none';
            };
            reader.readAsDataURL(file);

            if (uploadText) uploadText.innerText = "Enviando imagem...";
            
            const fileExt = file.name.split('.').pop();
            const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 7)}.${fileExt}`;
            const filePath = `services/${fileName}`;

            const { data, error } = await supabaseClient.storage
                .from('spa-images')
                .upload(filePath, file);

            if (error) {
                alert("Erro no upload da imagem. Certifique-se de que o bucket 'spa-images' está configurado como público no painel do Supabase.");
                console.error(error);
                if (uploadText) {
                    uploadText.innerText = "Clique para tentar novamente";
                    uploadText.style.display = 'block';
                }
                if (imagePreview) imagePreview.style.display = 'none';
            } else {
                const { data: publicUrlData } = supabaseClient.storage
                    .from('spa-images')
                    .getPublicUrl(filePath);

                if (serviceImageUrl) serviceImageUrl.value = publicUrlData.publicUrl;
                if (uploadText) {
                    uploadText.innerText = "Upload concluído com sucesso!";
                    uploadText.style.display = 'block';
                }
            }
        });
    }

    // Reset Form
    function resetForm() {
        if (serviceForm) serviceForm.reset();
        if (serviceId) serviceId.value = '';
        if (imagePreview) {
            imagePreview.style.display = 'none';
            imagePreview.src = '';
        }
        if (uploadText) {
            uploadText.style.display = 'block';
            uploadText.innerText = "Clique ou Arraste uma imagem para fazer upload";
        }
        if (formTitle) formTitle.innerText = "Adicionar Novo Serviço";
        if (saveBtn) saveBtn.innerText = "Salvar Serviço";
        if (cancelBtn) cancelBtn.style.display = 'none';
    }

    if (cancelBtn) cancelBtn.addEventListener('click', resetForm);

    function formatOrderStatus(status) {
        const labels = {
            pending: 'Pendente',
            pending_payment: 'Aguardando Pagamento',
            webhook_received: 'Webhook recebido',
            paid: 'Pago',
            canceled: 'Cancelado'
        };
        return labels[status] || status || 'Pendente';
    }

    // Orders List
    async function loadOrders() {
        if (!ordersList) return;
        ordersList.innerHTML = '<p style="text-align: center; color: rgba(255, 255, 255, 0.5); padding: var(--spacing-md);">Carregando vendas...</p>';

        const { data, error } = await supabaseClient
            .from('spa_orders')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(50);

        if (error) {
            ordersList.innerHTML = `<p style="color: #ff6b6b; text-align: center; padding: 20px;">Erro ao carregar vendas: ${escHtml(error.message)}</p>`;
            return;
        }

        if (!data || data.length === 0) {
            ordersList.innerHTML = '<p style="text-align: center; color: rgba(255, 255, 255, 0.5); padding: var(--spacing-md);">Nenhuma venda registrada ainda.</p>';
            return;
        }

        ordersList.innerHTML = '';
        data.forEach(order => {
            const createdAt = order.created_at ? new Date(order.created_at).toLocaleString('pt-BR') : '';
            const price = Number(order.service_price || order.price || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
            const item = document.createElement('div');
            item.className = 'service-list-item';
            item.innerHTML = `
                <div class="service-list-info">
                    <div class="service-list-name">
                        ${escHtml(order.service_name || 'Serviço')}
                        <span class="badge-pill">${escHtml(formatOrderStatus(order.payment_status || order.status))}</span>
                    </div>
                    <div class="service-list-meta">
                        Cliente: ${escHtml(order.customer_name || '-')} | ${escHtml(order.customer_phone || '-')} | ${escHtml(order.customer_email || '-')}
                    </div>
                    <div class="service-list-meta">
                        Valor: ${price} | Pedido: ${escHtml(order.id)} ${createdAt ? '| ' + escHtml(createdAt) : ''}
                    </div>
                </div>
            `;
            ordersList.appendChild(item);
        });
    }

    // Services CRUD
    async function loadServices() {
        if (!servicesList) return;
        servicesList.innerHTML = '<p style="text-align: center; color: rgba(255, 255, 255, 0.5); padding: var(--spacing-md);">Carregando serviços...</p>';
        
        const { data, error } = await supabaseClient
            .from('spa_services')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            servicesList.innerHTML = `<p style="color: #ff6b6b; text-align: center; padding: 20px;">Erro ao carregar do Supabase: ${escHtml(error.message)}</p>`;
            return;
        }

        if (data.length === 0) {
            servicesList.innerHTML = '<p style="text-align: center; color: rgba(255, 255, 255, 0.5); padding: var(--spacing-md);">Nenhum serviço cadastrado ainda.</p>';
            return;
        }

        servicesList.innerHTML = '';
        data.forEach(service => {
            const categoryNames = {
                massage: "Massagens",
                feet: "Pernas e Pés",
                scalp: "Scalp Therapy",
                combos: "Combos",
                voucher: "Voucher"
            };

            const item = document.createElement('div');
            item.className = 'service-list-item';
            item.innerHTML = `
                <img class="service-list-thumb" src="${escHtml(service.image_url || 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=120&h=120&fit=crop&crop=center')}" alt="${escHtml(service.name)}">
                <div class="service-list-info">
                    <div class="service-list-name">
                        ${escHtml(service.name)}
                        ${service.featured ? '<span class="badge-pill">Destaque</span>' : ''}
                        ${service.badge ? `<span class="badge-pill" style="background:#fff; color:#000;">${escHtml(service.badge)}</span>` : ''}
                    </div>
                    <div class="service-list-meta">
                        Categoria: ${escHtml(categoryNames[service.category] || service.category)} | Duração: ${escHtml(service.duration)} | Preço: R$ ${parseFloat(service.price).toFixed(2)}
                    </div>
                </div>
                <div class="service-list-actions">
                    <button class="btn btn-secondary btn-edit" data-id="${escHtml(service.id)}">Editar</button>
                    <button class="btn btn-danger btn-delete" data-id="${escHtml(service.id)}">Excluir</button>
                </div>
            `;
            servicesList.appendChild(item);
        });

        document.querySelectorAll('.btn-edit').forEach(btn => {
            btn.addEventListener('click', () => editService(btn.dataset.id, data));
        });

        document.querySelectorAll('.btn-delete').forEach(btn => {
            btn.addEventListener('click', () => deleteService(btn.dataset.id));
        });
    }

    function editService(id, services) {
        const service = services.find(s => s.id === id);
        if (!service) return;

        if (formTitle) formTitle.innerText = "Editar Serviço";
        if (saveBtn) saveBtn.innerText = "Atualizar Serviço";
        if (cancelBtn) cancelBtn.style.display = 'inline-flex';

        if (serviceId) serviceId.value = service.id;
        if (serviceCategory) serviceCategory.value = service.category;
        if (serviceName) serviceName.value = service.name;
        if (serviceDuration) serviceDuration.value = service.duration;
        if (servicePrice) servicePrice.value = service.price;
        if (serviceDescription) serviceDescription.value = service.description;
        if (serviceDetails) serviceDetails.value = service.details ? service.details.join('\n') : '';
        if (serviceImageUrl) serviceImageUrl.value = service.image_url;
        if (serviceFeatured) serviceFeatured.checked = service.featured;
        if (serviceBadge) serviceBadge.value = service.badge || '';

        if (service.image_url && imagePreview) {
            imagePreview.src = service.image_url;
            imagePreview.style.display = 'block';
            if (uploadText) uploadText.style.display = 'none';
        }
        
        document.getElementById('serviceForm')?.scrollIntoView({ behavior: 'smooth' });
    }

    async function deleteService(id) {
        if (!confirm("Tem certeza que deseja excluir este serviço? Esta ação não pode ser desfeita.")) return;

        const { error } = await supabaseClient
            .from('spa_services')
            .delete()
            .eq('id', id);

        if (error) {
            alert("Erro ao excluir: " + error.message);
        } else {
            loadServices();
            resetForm();
        }
    }

    if (serviceForm) {
        serviceForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const detailsList = (serviceDetails?.value || '').split('\n')
                .map(line => line.trim())
                .filter(line => line.length > 0);

            const payload = {
                category: serviceCategory.value,
                name: serviceName.value,
                duration: serviceDuration.value,
                price: parseFloat(servicePrice.value),
                description: serviceDescription.value,
                details: detailsList,
                image_url: serviceImageUrl?.value || 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=120&h=120&fit=crop&crop=center',
                featured: serviceFeatured ? serviceFeatured.checked : false,
                badge: serviceBadge?.value || null
            };

            const id = serviceId?.value;
            let result;

            if (id) {
                result = await supabaseClient.from('spa_services').update(payload).eq('id', id);
            } else {
                result = await supabaseClient.from('spa_services').insert([payload]);
            }

            if (result.error) {
                alert("Erro ao salvar serviço: " + result.error.message);
                console.error(result.error);
            } else {
                alert(id ? "Serviço atualizado com sucesso!" : "Serviço cadastrado com sucesso!");
                resetForm();
                loadServices();
            }
        });
    }

    // Tab Switching
    function showTab(tab) {
        const services = document.getElementById('tabServices');
        const promos = document.getElementById('tabPromos');
        const combos = document.getElementById('tabCombos');

        [services, promos, combos].forEach(t => { if (t) t.style.display = 'none'; });
        [sBtn, pBtn, cBtn].forEach(b => { if (b) b.classList.remove('admin-tab-active'); });

        if (tab === 'services') {
            if (services) services.style.display = '';
            if (sBtn) sBtn.classList.add('admin-tab-active');
        } else if (tab === 'promos') {
            if (promos) promos.style.display = '';
            if (pBtn) pBtn.classList.add('admin-tab-active');
            loadPromos();
        } else if (tab === 'combos') {
            if (combos) combos.style.display = '';
            if (cBtn) cBtn.classList.add('admin-tab-active');
            loadCombosAdmin();
            populateComboServiceCheckboxes();
        }
    }

    // Automatic weekly promotion
    const promosList = document.getElementById('promosList');
    async function loadPromos() {
        await renderWeeklyPromotionAdmin(supabaseClient, promosList, escHtml);
    }
    document.getElementById('refreshWeeklyPromotion')?.addEventListener('click', loadPromos);

    // Combos CRUD
    const comboForm = document.getElementById('comboForm');
    const comboIdInput = document.getElementById('comboIdInput');
    const comboNameInput = document.getElementById('comboNameInput');
    const comboDescInput = document.getElementById('comboDescInput');
    const comboBadgeInput = document.getElementById('comboBadgeInput');
    const comboDiscountInput = document.getElementById('comboDiscountInput');
    const comboImageUrlInput = document.getElementById('comboImageUrlInput');
    const comboActiveInput = document.getElementById('comboActiveInput');
    const combosList = document.getElementById('combosList');
    const comboFormTitle = document.getElementById('comboFormTitle');
    const comboSaveBtn = document.getElementById('comboSaveBtn');
    const comboCancelBtn = document.getElementById('comboCancelBtn');

    let allServicesForCombo = [];

    async function populateComboServiceCheckboxes(selectedIds = []) {
        const container = document.getElementById('comboServicesCheckboxes');
        if (!container) return;

        if (allServicesForCombo.length === 0) {
            const { data, error } = await supabaseClient
                .from('spa_services')
                .select('id, name, category, duration, price')
                .neq('category', 'voucher')
                .order('category', { ascending: true });
            if (error || !data) { container.innerHTML = '<p style="color:#ff6b6b;">Erro ao carregar.</p>'; return; }
            allServicesForCombo = data;
        }

        const catLabels = { massage: 'Massagens', feet: 'Pernas e Pés', scalp: 'Scalp Therapy', combos: 'Combos' };
        container.innerHTML = '';

        const grouped = {};
        allServicesForCombo.forEach(s => {
            if (!grouped[s.category]) grouped[s.category] = [];
            grouped[s.category].push(s);
        });

        Object.entries(grouped).forEach(([cat, svcs]) => {
            const groupLabel = document.createElement('div');
            groupLabel.style.cssText = 'font-size:0.72rem; letter-spacing:0.1em; text-transform:uppercase; color:rgba(194,178,128,0.7); margin-top:10px; margin-bottom:4px;';
            groupLabel.textContent = catLabels[cat] || cat;
            container.appendChild(groupLabel);

            svcs.forEach(s => {
                const label = document.createElement('label');
                label.style.cssText = 'display:flex; align-items:center; gap:10px; cursor:pointer; padding:8px 10px; border-radius:6px; transition:background 0.2s; font-size:0.88rem; color:rgba(255,255,255,0.8);';
                label.innerHTML = `
                    <input type="checkbox" value="${escHtml(s.id)}" ${selectedIds.includes(s.id) ? 'checked' : ''}
                        style="accent-color:var(--color-light-bg); width:16px; height:16px; flex-shrink:0; cursor:pointer;"
                        class="combo-service-checkbox">
                    <span>${escHtml(s.name)}</span>
                    <span style="margin-left:auto; font-size:0.75rem; color:rgba(255,255,255,0.4);">⏱ ${escHtml(s.duration)} &middot; R$ ${parseFloat(s.price).toFixed(2)}</span>
                `;
                label.addEventListener('mouseenter', () => label.style.background = 'rgba(255,255,255,0.04)');
                label.addEventListener('mouseleave', () => label.style.background = '');
                container.appendChild(label);
            });
        });

        container.addEventListener('change', () => {
            const checked = container.querySelectorAll('.combo-service-checkbox:checked');
            if (checked.length > 3) {
                checked[checked.length - 1].checked = false;
                alert('Máximo de 3 terapias por combo.');
            }
        });
    }

    async function loadCombosAdmin() {
        if (!combosList) return;
        combosList.innerHTML = '<p style="text-align:center;color:rgba(255,255,255,0.5);padding:var(--spacing-md);">Carregando...</p>';

        const { data, error } = await supabaseClient
            .from('spa_combos')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            combosList.innerHTML = `<p style="color:#ff6b6b;text-align:center;padding:20px;">Erro: ${escHtml(error.message)}</p>`;
            return;
        }

        if (!data || data.length === 0) {
            combosList.innerHTML = '<p style="text-align:center;color:rgba(255,255,255,0.5);padding:var(--spacing-md);">Nenhum combo cadastrado ainda.</p>';
            return;
        }

        if (allServicesForCombo.length === 0) await populateComboServiceCheckboxes();

        combosList.innerHTML = '';
        data.forEach(combo => {
            const services = allServicesForCombo.filter(s => (combo.service_ids || []).includes(s.id));
            const total = services.reduce((sum, s) => sum + parseFloat(s.price), 0);
            const disc = combo.discount_percent ?? 15;
            const final = total * (1 - disc / 100);

            const item = document.createElement('div');
            item.className = 'service-list-item';
            item.style.flexDirection = 'column';
            item.style.alignItems = 'flex-start';
            item.innerHTML = `
                <div style="display:flex; width:100%; align-items:flex-start; gap:12px;">
                    <div class="service-list-info" style="flex:1;">
                        <div class="service-list-name">
                            ${escHtml(combo.name)}
                            ${combo.active
                                ? '<span class="badge-pill" style="background:rgba(194,178,128,0.8);color:#0A0A0A;">Ativo</span>'
                                : '<span class="badge-pill" style="background:rgba(255,255,255,0.1);">Inativo</span>'}
                            ${combo.badge ? `<span class="badge-pill" style="background:transparent;border:1px solid rgba(194,178,128,0.4);color:rgba(194,178,128,0.9);">${escHtml(combo.badge)}</span>` : ''}
                        </div>
                        <div class="service-list-meta">
                            Terapias: ${services.map(s => s.name).join(' + ') || 'Nenhuma'}
                        </div>
                        <div class="service-list-meta">
                            Desconto: -${disc}% &middot;
                            ${total > 0 ? `De R$ ${total.toFixed(2)} por` : 'Total:'}
                            <strong style="color:rgba(194,178,128,0.9);"> R$ ${final.toFixed(2)}</strong>
                        </div>
                    </div>
                    <div class="service-list-actions">
                        <button class="btn btn-secondary combo-edit-btn" data-id="${escHtml(combo.id)}">Editar</button>
                        <button class="btn btn-danger combo-delete-btn" data-id="${escHtml(combo.id)}">Excluir</button>
                    </div>
                </div>
            `;
            combosList.appendChild(item);
        });

        document.querySelectorAll('.combo-edit-btn').forEach(btn => {
            btn.addEventListener('click', () => editCombo(btn.dataset.id, data));
        });
        document.querySelectorAll('.combo-delete-btn').forEach(btn => {
            btn.addEventListener('click', () => deleteCombo(btn.dataset.id));
        });
    }

    function editCombo(id, combos) {
        const combo = combos.find(c => c.id === id);
        if (!combo) return;
        if (comboFormTitle) comboFormTitle.innerText = 'Editar Combo';
        if (comboSaveBtn) comboSaveBtn.innerText = 'Atualizar Combo';
        if (comboCancelBtn) comboCancelBtn.style.display = 'inline-flex';
        if (comboIdInput) comboIdInput.value = combo.id;
        if (comboNameInput) comboNameInput.value = combo.name;
        if (comboDescInput) comboDescInput.value = combo.description || '';
        if (comboBadgeInput) comboBadgeInput.value = combo.badge || '';
        if (comboDiscountInput) comboDiscountInput.value = combo.discount_percent ?? 15;
        if (comboImageUrlInput) comboImageUrlInput.value = combo.image_url || '';
        if (comboActiveInput) comboActiveInput.checked = combo.active;
        populateComboServiceCheckboxes(combo.service_ids || []);
        document.getElementById('comboForm')?.scrollIntoView({ behavior: 'smooth' });
    }

    function resetComboForm() {
        if (comboForm) comboForm.reset();
        if (comboIdInput) comboIdInput.value = '';
        if (comboDiscountInput) comboDiscountInput.value = 15;
        if (comboFormTitle) comboFormTitle.innerText = 'Criar Novo Combo';
        if (comboSaveBtn) comboSaveBtn.innerText = 'Salvar Combo';
        if (comboCancelBtn) comboCancelBtn.style.display = 'none';
        populateComboServiceCheckboxes();
    }

    if (comboCancelBtn) comboCancelBtn.addEventListener('click', resetComboForm);

    async function deleteCombo(id) {
        if (!confirm('Excluir este combo?')) return;
        const { error } = await supabaseClient.from('spa_combos').delete().eq('id', id);
        if (error) alert('Erro ao excluir: ' + error.message);
        else loadCombosAdmin();
    }

    if (comboForm) {
        comboForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const checked = document.querySelectorAll('.combo-service-checkbox:checked');
            const serviceIds = Array.from(checked).map(cb => cb.value);

            if (serviceIds.length === 0) { alert('Selecione pelo menos 1 terapia.'); return; }
            if (serviceIds.length > 3) { alert('Máximo de 3 terapias.'); return; }

            const payload = {
                name: comboNameInput.value.trim(),
                description: comboDescInput.value.trim() || null,
                badge: comboBadgeInput.value.trim() || null,
                discount_percent: parseInt(comboDiscountInput.value) || 15,
                image_url: comboImageUrlInput.value.trim() || null,
                active: comboActiveInput.checked,
                service_ids: serviceIds
            };

            const id = comboIdInput.value;
            let result;
            if (id) {
                result = await supabaseClient.from('spa_combos').update(payload).eq('id', id);
            } else {
                result = await supabaseClient.from('spa_combos').insert([payload]);
            }

            if (result.error) {
                alert('Erro ao salvar combo: ' + result.error.message);
            } else {
                alert(id ? 'Combo atualizado!' : 'Combo criado com sucesso!');
                resetComboForm();
                loadCombosAdmin();
            }
        });
    }
});
