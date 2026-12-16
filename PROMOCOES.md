# Promoção semanal automática

Atualização em produção confirmada nesta conversa: arquivos novos na Hostinger, migração aplicada no projeto `fohlocbpwsqxseiwnzvl` e checkout publicado usando `capim_weekly_promotion`. A consulta pública retornou HTTP 200 e a oferta apareceu no navegador em computador e celular.

## Comportamento

- Uma terapia é sorteada e registrada no Supabase do site por semana. Todos veem o mesmo serviço, inclusive após atualizar a página ou acessar de outro aparelho.
- Semana de segunda-feira, 00h, até a segunda seguinte, 00h, em `America/Sao_Paulo`. O primeiro acesso do site, admin ou checkout na nova semana realiza o sorteio. Não depende de computador ligado, cron ou agendamento no Codex.
- Desconto fixo de 10%, arredondado para centavos. Alterar o preço no catálogo mantém o mesmo serviço escolhido e recalcula os 10% na próxima consulta.
- Participam `massage`, `feet` e `scalp` com preço válido. Combos e vouchers ficam fora para preservar suas condições próprias. Com mais de uma opção, o último serviço sorteado não se repete imediatamente. Com apenas um, ele continua elegível.
- Sem terapia elegível, a seção pública fica oculta e o admin informa o motivo. Se o serviço for excluído do catálogo, sua promoção é excluída pela relação já existente e outro serviço pode ser sorteado na mesma semana. Se o serviço apenas perder a elegibilidade, a oferta fica oculta até ele ser corrigido ou a semana mudar.
- O admin passa a consultar a oferta automática. “Atualizar visualização” consulta o mesmo sorteio; não sorteia de novo.
- O checkout confere a promoção atual no servidor. IDs vencidos, manuais ou vinculados a outro serviço são recusados antes de criar pedido ou chamar a InfinitePay. Compras pelo preço normal continuam funcionando.
- A confirmação de pagamento, os vouchers e o registro financeiro de vendas no SaaS preservam o código existente.

## Instalação coordenada

Projeto do site: `fohlocbpwsqxseiwnzvl`. Não execute no outro projeto `npzsyrwuqxdqbsmzzsqd`.

1. Guarde uma cópia dos arquivos atuais da hospedagem e dos valores `id, active` em `spa_promotions`. As promoções manuais permanecem no banco, mas ficam inativas quando a oferta automática é consultada.
2. No SQL Editor do projeto do site, execute `supabase/migrations/20261110234013_automatic_weekly_promotion.sql`. É uma atualização aditiva e reaplicável: acrescenta a semana, um índice e as funções. Não altera pedidos, serviços, políticas existentes ou integração financeira.
3. Publique a função de checkout atualizada a partir deste diretório:

   ```powershell
   supabase.cmd functions deploy capim-store --project-ref fohlocbpwsqxseiwnzvl --use-api --no-verify-jwt
   ```

   A função já estava com `verify_jwt=false`: checkout e webhook são públicos e o uso de vouchers mantém sua autorização interna. Esta publicação preserva esse comportamento.
4. Envie e extraia o ZIP `releases/capim-promocao-semanal-hostinger-2026-11-10.zip` em `public_html`, substituindo os arquivos de mesmo nome. Ele contém somente a versão pública compilada. Não envie SQL nem código-fonte da função para `public_html`.
5. Abra o site e o admin em janela privativa. Confira uma oferta de 10%, o mesmo serviço nos dois locais e o valor no modal. Na homologação, confira o pagamento real, seu voucher e o lançamento da venda no SaaS.

Os três componentes devem ser instalados na mesma janela de publicação. Publicar apenas o site sem a função SQL oculta as promoções; publicar apenas o checkout novo pode recusar a oferta manual antiga.

Para compilar novamente, use `npm run build`. Para uma consulta técnica depois da instalação, execute `select public.capim_weekly_promotion();` no SQL Editor do site. Essa consulta efetiva o sorteio se ainda não houver um na semana.

## Validação realizada

- Compilação de produção aprovada.
- PostgreSQL 18 temporário: migração aplicada e reaplicada; catálogo vazio, categorias, 10%, arredondamento, estabilidade, acesso anônimo autorizado à RPC, mudança de preço, indisponibilidade, virada de segunda em Brasília e mudança de ano.
- Doze consultas simultâneas produziram um único sorteio.
- Handler real de checkout executado com banco e InfinitePay simulados: valor em centavos, promoção vencida ou de outro serviço, catálogo sem oferta e compra sem promoção. Nenhum pedido ou pagamento real foi criado.
- Playwright Chromium em `http://127.0.0.1:3000/`, 1440×1000 e 390×844: página pública, modal, envio do ID promocional, login administrativo simulado, consulta, atualização e estado vazio. Sem erro JavaScript, sobreposição do Vite ou rolagem horizontal. Plugin Browser indisponível; usado Playwright já instalado no ambiente.

A validação local inicial não alterou a produção. Depois da instalação dos arquivos pelo usuário, a investigação encontrou a função semanal ausente no banco consultado pelo site. A migração foi então aplicada no projeto correto e a oferta foi validada no site público: Scalp Therapy Experience, de R$ 390 por R$ 351. O checkout remoto já utilizava a nova RPC. O teste em produção abriu somente o modal, sem criar pedido ou pagamento; não houve erro JavaScript ou rolagem horizontal no celular. A aprovação de pagamento real e seu lançamento financeiro continuam dependendo de uma compra de homologação.
