# Vouchers personalizados — Capim-Cidreira

Implementação local: escolha da experiência, três artes ilustrativas aprovadas, selo dourado e logo original, destinatário, remetente, mensagem, prévia, revisão, checkout InfinitePay e página de acompanhamento. A validade aprovada é de 90 dias após a confirmação do pagamento. A impressão permite salvar PDF pelo navegador; não há envio automático por e-mail ou WhatsApp.

## Instalação

1. No SQL Editor do projeto Supabase atual, execute `supabase/voucher_personalization.sql`. A atualização acrescenta cinco campos à tabela existente `spa_orders` e um índice único para o código. Não substitui tabelas ou políticas existentes. Antes de publicar, confirme que as políticas da tabela de pedidos permitem acesso apenas à equipe autorizada; nomes e mensagens de presentes são dados privados.
2. No `capim_config.php` existente, fora de `public_html`, acrescente `define('VOUCHER_ADMIN_USER_IDS', ['UUID_DO_USUARIO_DA_EQUIPE']);`. Use os UUIDs dos usuários autorizados em Supabase → Authentication → Users. O endpoint de utilização verifica o usuário pelo Supabase Auth e exige sua presença nessa lista. Sem configuração, o uso é bloqueado.
3. Preserve `SUPABASE_SECRET_KEY`, `SITE_URL` e `INFINITEPAY_TAG` existentes. `SITE_URL` deve ser o endereço público efetivo do site. Os links dos vouchers usam esse endereço.
4. Execute `npm run build` e publique o conteúdo de `dist/`. Preserve o arquivo privado de configuração. Os novos arquivos públicos são `voucher.html`, `api/voucher-common.php`, `api/voucher-status.php`, `api/voucher-redeem.php`, os recursos de `assets/` e `vouchers/*.webp` e `fonts/`. Publique também o checkout e o webhook atualizados no mesmo lançamento.
5. Faça uma compra de homologação: personalize → revise → preencha dados do comprador → pague → confirme que a página mostra o voucher somente depois do webhook. Confira o preço cobrado, a validade, a impressão, o compartilhamento, o uso pelo administrador autorizado e a rejeição de uma segunda utilização.

## Regras e acesso

- O preço e o nome da experiência são obtidos do catálogo no servidor; o navegador não define o valor cobrado.
- O cartão não exibe o preço ou os contatos pessoais do comprador.
- A personalização é validada no servidor e salva no pedido antes da geração do pagamento.
- Cada voucher recebe código aleatório e um token de acesso de 256 bits. Somente o hash SHA-256 do token fica no banco. O link mantém o token no fragmento `#token=…`; a consulta envia-o no corpo de um POST.
- Quem recebe o link pode consultar o voucher; o código do cartão sozinho não permite acesso à página.
- O comprador volta da InfinitePay para `voucher.html`. O último link também fica disponível na seção de vouchers neste navegador, quando o armazenamento local é permitido. Não há recuperação entre dispositivos ou envio automático de link por e-mail nesta versão; o comprador deve guardar ou copiar o endereço.
- Durante a espera, a página verifica o estado a cada cinco segundos por até dois minutos. Também oferece verificação manual e contato com o spa.
- A confirmação de pagamento existente verifica a InfinitePay e o valor antes de gravar `paid`. A validade é definida nesse mesmo update; chamadas repetidas não renovam o prazo.
- O registro de utilização é um update condicional único: exige pedido pago, prazo vigente e ausência de uso anterior. Chamadas simultâneas não podem consumir o mesmo voucher duas vezes.
- A compra não reserva um horário. O agendamento ocorre com o spa.

## Validação local

O fluxo de interface foi verificado com Playwright Chromium em 1536×1024 e 390×844. As chamadas ao catálogo, checkout e estado de pagamento foram simuladas nos testes para evitar cobranças ou escrita de pedidos reais. Não ocorreram erros de aplicação no teste final. A compilação de produção foi executada.

Os endpoints foram executados com PHP 8.5.11 e provedores HTTP locais simulados: validação, preço do catálogo, token de acesso, espera de pagamento, conferência do valor, validade, repetição do webhook, ausência de contatos do comprador na resposta pública, autorização administrativa, uso único, vencimento e checkout comum passaram. O SQL foi aplicado e reaplicado em PostgreSQL 18 temporário; a segunda tentativa de utilização não alterou a linha. O PDF de impressão também foi gerado durante os testes.

A atualização do banco de produção, suas políticas de acesso, as credenciais da hospedagem, o redirecionamento real da InfinitePay e a cobrança real precisam ser verificados no ambiente de homologação após a instalação.

## Redesign aprovado — 12/10/2026

A versão atual usa três artes ilustrativas aprovadas pelo cliente: Essência natural (`botanical`), Luz & aconchego (`candles`) e Um momento a dois (`couple`). As fotos reais foram retiradas dos vouchers a pedido do cliente. A logo original aparece no cabeçalho; o selo dourado e a moldura botânica foram criados com base nas referências enviadas. Ilustrações não representam serviços adicionais: essa informação aparece na seleção do estilo.

A constante `VOUCHER_DESIGNS` em `src/js/voucher-card.js` define as artes. Identificadores antigos continuam reconhecidos e usam as novas ilustrações. O servidor já aceita os três identificadores atuais; não é necessária nova migração para este redesign.

A personalização tem três etapas: experiência e estilo → nomes e mensagem → revisão. A prévia é atualizada em tempo real, o preço fica fora do cartão e o comprador pode voltar sem perder seus dados. Em celulares, há atalhos para ver a prévia e voltar ao formulário. A página do voucher apresenta envio do presente, cópia do link, impressão/PDF e instruções de agendamento.

As artes de publicação estão em `public/vouchers/*.webp`, otimizadas para carregamento. Os originais estão em `design-assets/voucher-2026-10-12/` e não entram no pacote. As fontes locais e as licenças ficam em `public/fonts/`, garantindo a tipografia do cartão sem depender do Google Fonts.

### Comparação visual

- Paleta: marfim, verde e dourado das referências; vinho no modelo de velas.
- Tipografia: nome destacado em caligrafia e títulos serifados; nomes longos recebem tipografia mais legível.
- Composição: logo à esquerda, selo dourado no alto, mensagem central e ilustração com moldura à direita.
- Imagens: as três artes aprovadas são mantidas, com enquadramento oval ou em arco, sem fotos reais.
- Informação: validade e código reais são preenchidos pelo sistema; datas e nomes dos exemplos não são copiados.
- Adaptação intencional: no celular, o cartão é vertical para manter os textos legíveis. Na impressão, volta ao A4 em paisagem.

### Validação desta revisão

Playwright Chromium em 1440×1000, 1484×1060 (dimensões de uma referência), 390×844 e 320×740. Plugin Browser indisponível; usada a alternativa Playwright. Conferidos: três estilos, fontes e imagens, campos obrigatórios, mensagem sugerida, prévia, revisão, preservação dos dados, checkout simulado, voucher emitido, cópia do link, botão de impressão, link de agendamento e estados pendente/utilizado/vencido. Sem erro JavaScript ou sobreposição de erro do Vite. Celular sem rolagem horizontal.

PDFs de exemplo, texto longo e limite de campos: uma página, com código e rodapé preservados. Ajustado o caso extremo de nomes com 70 caracteres e mensagem de 240 caracteres, inclusive quebras de linha, para impedir corte na impressão. Os testes de pagamento usaram respostas simuladas; não houve cobrança, emissão real, alteração de banco ou publicação na hospedagem nesta revisão. A API PHP não foi alterada neste redesign; a validação de ponta a ponta com o provedor real continua dependendo da hospedagem.
