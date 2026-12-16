import { renderWeeklyPromotionAdmin } from './src/js/weekly-promotion.js';
import { createCheckoutAlerts } from './src/js/checkout-alerts.js';
// ===================================
// Painel Administrativo — Script Completo e Seguro
// Capim Cidreira Spa Terapêutico
// ===================================

import { createClient } from '@supabase/supabase-js';
import '/src/css/voucher.css';

(function() {
    const SUPABASE_URL = "https://fohlocbpwsqxseiwnzvl.supabase.co";
    const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZvaGxvY2Jwd3NxeHNlaXduenZsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQzNTE2MDcsImV4cCI6MjA5OTkyNzYwN30.82UZCkB8fGGTKLtXFsaQEbXiTQjCYzzw9DquyYgQJfY";

    let supabaseClient = null;

    function initSupabase() {
        supabaseClient = createClient(SUPABASE_URL, SUPABASE_KEY, {
            global: { fetch: (input, options) => fetch(input, { ...options, cache: 'no-store' }) }
        });
    }

    function escHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    document.addEventListener('DOMContentLoaded', () => {
        initSupabase();
        if (!supabaseClient) return;

        // DOM Elements
        const loginOverlay = document.getElementById('loginOverlay');
        const loginForm = document.getElementById('loginForm');
        const adminEmailInput = document.getElementById('adminEmail');
        const adminPasswordInput = document.getElementById('adminPassword');
        const loginError = document.getElementById('loginError');
        const forgotPasswordBtn = document.getElementById('forgotPasswordBtn');
        const resetPasswordMessage = document.getElementById('resetPasswordMessage');
        const passwordRecoveryPanel = document.getElementById('passwordRecoveryPanel');
        const passwordRecoveryForm = document.getElementById('passwordRecoveryForm');
        const newAdminPassword = document.getElementById('newAdminPassword');
        const confirmAdminPassword = document.getElementById('confirmAdminPassword');
        const saveNewPasswordBtn = document.getElementById('saveNewPasswordBtn');
        const passwordRecoveryMessage = document.getElementById('passwordRecoveryMessage');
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
        const checkoutAlerts = createCheckoutAlerts(supabaseClient, document.getElementById('checkoutAlerts'));
        const refreshOrders = document.getElementById('refreshOrders');
        const ordersSyncStatus = document.getElementById('ordersSyncStatus');
        let salesTimer = null, salesRequest = 0, salesLoading = false, lastSalesView = null;
        function refreshVisibleSales() {
            if (salesTimer !== null && !document.hidden && !salesLoading) void loadOrders();
        }
        refreshOrders.addEventListener('click', refreshVisibleSales);
        document.addEventListener('visibilitychange', refreshVisibleSales);
        window.addEventListener('focus', refreshVisibleSales);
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

        // Recuperação de senha
        let recoveryMode = window.location.hash.includes('type=recovery') ||
            window.location.search.includes('type=recovery');

        function setAuthMessage(element, message, type = 'info') {
            if (!element) return;
            element.textContent = message || '';
            element.classList.remove('auth-message-error', 'auth-message-success');
            if (type === 'error') element.classList.add('auth-message-error');
            if (type === 'success') element.classList.add('auth-message-success');
        }

        function showRecoveryMode() {
            recoveryMode = true;
            if (loginOverlay) loginOverlay.style.display = 'flex';
            if (loginForm) loginForm.style.display = 'none';
            if (forgotPasswordBtn) forgotPasswordBtn.style.display = 'none';
            if (loginError) loginError.style.display = 'none';
            if (resetPasswordMessage) resetPasswordMessage.style.display = 'none';
            if (passwordRecoveryPanel) passwordRecoveryPanel.hidden = false;
            if (newAdminPassword) newAdminPassword.focus();
        }

        function showLoginMode(message = '') {
            recoveryMode = false;
            if (loginOverlay) loginOverlay.style.display = 'flex';
            if (loginForm) loginForm.style.display = '';
            if (forgotPasswordBtn) forgotPasswordBtn.style.display = '';
            if (passwordRecoveryPanel) passwordRecoveryPanel.hidden = true;
            if (resetPasswordMessage) resetPasswordMessage.style.display = '';
            setAuthMessage(resetPasswordMessage, message, message ? 'success' : 'info');
        }

        supabaseClient.auth.onAuthStateChange((event) => {
            if (event === 'SIGNED_OUT') {
                clearInterval(salesTimer);
                salesTimer = null;
                salesRequest++;
                salesLoading = false;
                lastSalesView = null;
                ordersList.replaceChildren();
                checkoutAlerts.clear();
                ordersSyncStatus.textContent = '';
                if (loginOverlay) loginOverlay.style.display = 'flex';
            }
            if (event === 'PASSWORD_RECOVERY') {
                showRecoveryMode();
            }
        });

        if (recoveryMode) {
            showRecoveryMode();
        }

        if (forgotPasswordBtn) {
            forgotPasswordBtn.addEventListener('click', async () => {
                const email = adminEmailInput ? adminEmailInput.value.trim() : '';

                if (!email) {
                    setAuthMessage(resetPasswordMessage, 'Digite seu e-mail acima para receber o link de recuperação.', 'error');
                    if (adminEmailInput) adminEmailInput.focus();
                    return;
                }

                forgotPasswordBtn.disabled = true;
                forgotPasswordBtn.textContent = 'Enviando...';
                setAuthMessage(resetPasswordMessage, '');

                try {
                    const redirectTo = 'https://app.rotileve.com.br/reset-password';
                    const { error } = await supabaseClient.auth.resetPasswordForEmail(email, { redirectTo });

                    if (error) {
                        console.error('Erro ao solicitar recuperação de senha:', error);
                        setAuthMessage(resetPasswordMessage, 'Não foi possível enviar o link agora. Tente novamente em alguns minutos.', 'error');
                    } else {
                        setAuthMessage(
                            resetPasswordMessage,
                            'Se o e-mail estiver cadastrado, você receberá um link para criar uma nova senha.',
                            'success'
                        );
                    }
                } catch (err) {
                    console.error('Erro inesperado na recuperação de senha:', err);
                    setAuthMessage(resetPasswordMessage, 'Não foi possível enviar o link agora. Tente novamente em alguns minutos.', 'error');
                } finally {
                    forgotPasswordBtn.disabled = false;
                    forgotPasswordBtn.textContent = 'Esqueci minha senha';
                }
            });
        }

        if (passwordRecoveryForm) {
            passwordRecoveryForm.addEventListener('submit', async (e) => {
                e.preventDefault();

                const password = newAdminPassword ? newAdminPassword.value : '';
                const confirmation = confirmAdminPassword ? confirmAdminPassword.value : '';

                if (password.length < 8) {
                    setAuthMessage(passwordRecoveryMessage, 'A nova senha deve ter pelo menos 8 caracteres.', 'error');
                    return;
                }

                if (password !== confirmation) {
                    setAuthMessage(passwordRecoveryMessage, 'As senhas digitadas não são iguais.', 'error');
                    return;
                }

                if (saveNewPasswordBtn) {
                    saveNewPasswordBtn.disabled = true;
                    saveNewPasswordBtn.textContent = 'Salvando...';
                }
                setAuthMessage(passwordRecoveryMessage, '');

                const { error } = await supabaseClient.auth.updateUser({ password });

                if (error) {
                    console.error('Erro ao atualizar senha:', error);
                    setAuthMessage(passwordRecoveryMessage, 'Não foi possível alterar a senha. Solicite um novo link de recuperação.', 'error');
                    if (saveNewPasswordBtn) {
                        saveNewPasswordBtn.disabled = false;
                        saveNewPasswordBtn.textContent = 'Salvar nova senha';
                    }
                    return;
                }

                await supabaseClient.auth.signOut();
                window.history.replaceState({}, document.title, window.location.pathname);
                if (newAdminPassword) newAdminPassword.value = '';
                if (confirmAdminPassword) confirmAdminPassword.value = '';
                if (saveNewPasswordBtn) {
                    saveNewPasswordBtn.disabled = false;
                    saveNewPasswordBtn.textContent = 'Salvar nova senha';
                }
                showLoginMode('Senha alterada com sucesso. Entre com sua nova senha.');
            });
        }

        const mfaForm = document.getElementById('mfaForm');
        const mfaCode = document.getElementById('mfaCode');
        let factorId = null;
        function setLoginError(message) {
            if (loginError) { loginError.textContent = message; loginError.style.display = 'block'; }
        }
        async function openManagerPanel() {
            const assurance = await supabaseClient.auth.mfa.getAuthenticatorAssuranceLevel();
            if (assurance.error) { setLoginError('Não foi possível verificar a sessão. Entre novamente.'); return; }
            if (assurance.data.nextLevel === 'aal2' && assurance.data.currentLevel !== 'aal2') {
                const factors = await supabaseClient.auth.mfa.listFactors();
                factorId = factors.data?.totp?.[0]?.id;
                if (!factorId) { setLoginError('Não foi possível localizar o seu autenticador.'); return; }
                loginForm.style.display = 'none';
                forgotPasswordBtn.style.display = 'none';
                mfaForm.hidden = false;
                mfaCode.focus();
                return;
            }
            mfaForm.hidden = true;
            const { data: allowed, error } = await supabaseClient.rpc('capim_is_manager');
            if (error || allowed !== true) {
                if (!error) await supabaseClient.auth.signOut({ scope: 'local' });
                loginForm.style.display = '';
                forgotPasswordBtn.style.display = '';
                if (loginOverlay) loginOverlay.style.display = 'flex';
                if (loginError) {
                    loginError.textContent = error ? 'Não foi possível conferir seu acesso. Tente novamente.' : 'Esta conta não tem acesso ao painel do spa.';
                    loginError.style.display = 'block';
                }
                return;
            }
            if (loginOverlay) loginOverlay.style.display = 'none';
            if (salesTimer === null) salesTimer = setInterval(refreshVisibleSales, 15000);
            await Promise.all([loadServices(), loadOrders()]);
        }
        mfaForm.addEventListener('submit', async event => {
            event.preventDefault();
            const submit = mfaForm.querySelector('button[type="submit"]');
            submit.disabled = true;
            try {
                const { error } = await supabaseClient.auth.mfa.challengeAndVerify({factorId, code: mfaCode.value.trim()});
                mfaCode.value = '';
                if (error) { setLoginError('Código inválido ou expirado. Tente o próximo código.'); return; }
                if (loginError) loginError.style.display = 'none';
                await openManagerPanel();
            } finally { submit.disabled = false; }
        });
        document.getElementById('cancelMfa').addEventListener('click', async () => {
            await supabaseClient.auth.signOut({scope: 'local'});
            window.location.reload();
        });

        supabaseClient.auth.getSession().then(async ({ data }) => {
            if (data && data.session && !recoveryMode) {
                await openManagerPanel();
            } else if (!recoveryMode) {
                if (loginOverlay) loginOverlay.style.display = 'flex';
            }
        }).catch(err => {
            console.error("Erro na checagem de sessão:", err);
            if (!recoveryMode && loginOverlay) loginOverlay.style.display = 'flex';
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

                const email = adminEmailInput ? adminEmailInput.value.trim() : '';
                const password = adminPasswordInput ? adminPasswordInput.value : '';

                const { error } = await supabaseClient.auth.signInWithPassword({ email, password });

                if (error) {
                    if (loginError) {
                        loginError.textContent = 'E-mail ou senha incorretos.';
                        loginError.style.display = 'block';
                    }
                } else {
                    await openManagerPanel();
                }
                if (loginBtn) {
                    loginBtn.disabled = false;
                    loginBtn.textContent = 'Entrar';
                }
            });
        }

        // Logout
        if (logoutBtn) {
            logoutBtn.addEventListener('click', async () => {
                await supabaseClient.auth.signOut({ scope: 'local' });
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
                    alert("Erro no upload da imagem. Certifique-se de que o bucket 'spa-images' está configurado como público no Supabase.");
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
            if (!ordersList || salesTimer === null) return;
            void checkoutAlerts.refresh();
            const request = ++salesRequest;
            salesLoading = true;
            refreshOrders.disabled = true;

            const { data, error } = await supabaseClient
                .from('spa_orders')
                .select('id,service_name,price,status,created_at,customer_name,customer_phone,customer_email,voucher_data,voucher_code,voucher_expires_at,voucher_redeemed_at')
                .order('created_at', { ascending: false })
                .limit(50);

            if (request !== salesRequest) return;
            salesLoading = false;
            refreshOrders.disabled = false;
            if (error) {
                ordersSyncStatus.textContent = 'Falha ao atualizar. Clique em Atualizar vendas para tentar novamente.';
                if (lastSalesView === null) ordersList.replaceChildren();
                return;
            }
            ordersSyncStatus.textContent = 'Atualizado às ' + new Date().toLocaleTimeString('pt-BR');
            const view = JSON.stringify([data, (data || []).map(o => o.voucher_expires_at && Date.parse(o.voucher_expires_at) < Date.now())]);
            if (view === lastSalesView) return;
            lastSalesView = view;

            if (!data || data.length === 0) {
                ordersList.innerHTML = '<p style="text-align: center; color: rgba(255, 255, 255, 0.5); padding: var(--spacing-md);">Nenhuma venda registrada ainda.</p>';
                return;
            }

            ordersList.innerHTML = '';
            data.forEach(order => {
                const createdAt = order.created_at ? new Date(order.created_at).toLocaleString('pt-BR') : '';
                const priceVal = Number(order.service_price || order.price || 0);
                const priceFormatted = priceVal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
                const item = document.createElement('div');
                item.className = 'service-list-item';
                item.innerHTML = `
                    <div class="service-list-info">
                        <div class="service-list-name">
                            ${escHtml(order.service_name || 'Serviço')}
                            <span class="badge-pill">${escHtml(formatOrderStatus(order.status))}</span>
                        </div>
                        <div class="service-list-meta">
                            Cliente: ${escHtml(order.customer_name || '-')} | ${escHtml(order.customer_phone || '-')} | ${escHtml(order.customer_email || '-')}
                        </div>
                        <div class="service-list-meta">
                            Valor: ${priceFormatted} | Pedido: ${escHtml(order.id)} ${createdAt ? '| ' + escHtml(createdAt) : ''}
                        </div>
                    </div>
                `;
                if (order.voucher_data) {
                    const gift = order.voucher_data;
                    const details = document.createElement('div');
                    details.className = 'service-list-meta gift-admin-meta';
                    const state = order.voucher_redeemed_at ? 'Utilizado' : order.status !== 'paid' ? 'Aguardando pagamento' : new Date(order.voucher_expires_at) < new Date() ? 'Vencido' : 'Disponível';
                    const recipient = gift.kind === 'personal' ? `Uso próprio · Titular: ${gift.recipient}` : `Para: ${gift.recipient} · De: ${gift.sender}\nMensagem: ${gift.message || 'Padrão'}`;
                    details.textContent = `Voucher ${order.voucher_code || ''} · ${state}\n${recipient}\nValidade: ${order.voucher_expires_at ? new Date(order.voucher_expires_at).toLocaleDateString('pt-BR') : '90 dias após confirmação'}`;
                    item.querySelector('.service-list-info').append(details);
                    if (state === 'Disponível') {
                        const use = document.createElement('button'); use.type = 'button'; use.className = 'btn btn-primary'; use.textContent = 'Registrar utilização do voucher';
                        use.addEventListener('click', async () => {
                            if (!confirm(`Registrar a utilização do voucher de ${gift.recipient}? Ele só poderá ser utilizado uma vez.`)) return;
                            use.disabled = true;
                            try {
                                const {data:{session}} = await supabaseClient.auth.getSession();
                                const response = await fetch('/api/voucher-redeem.php', {method:'POST', headers:{'Content-Type':'application/json', Authorization:`Bearer ${session?.access_token || ''}`}, body:JSON.stringify({order_id:order.id})});
                                const result = await response.json();
                                if (!response.ok || !result.ok) throw new Error(result.error || 'Não foi possível registrar o uso.');
                                await loadOrders();
                            } catch (error) { alert(error.message); use.disabled = false; }
                        });
                        item.querySelector('.service-list-info').append(use);
                    }
                }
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

            if (!data || data.length === 0) {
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

    });
})();
