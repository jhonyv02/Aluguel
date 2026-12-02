# Aluguel por Temporada Ágil — Node.js (versão recuperada)

Projeto reconstruído do ZIP V2 anterior e das alterações de backend registradas na conversa. Preserva quiz, presentes, checkout com quatro adicionais e remove o cabeçalho superior. Não é um backup byte a byte do repositório apagado.

## Publicação na Hostinger
1. Extraia o ZIP e envie os arquivos à raiz da branch main do novo repositório Aluguel, incluindo `src/`, `public/`, `server/`, `server.js`, `package.json`, `materiais-pagos/` e arquivos ocultos de configuração. Não envie o ZIP fechado.
2. No hPanel, crie/importe uma aplicação Node.js, não um site estático. Framework Express; Node.js 22 (mínimo 22.12); raiz `./`; instalação `npm install`; build `npm run build`; arquivo de entrada `server.js`; inicialização `npm start`. O Express serve `dist/`.
3. Crie um banco MySQL na Hostinger e configure as variáveis de `.env.example` no painel. Use o host informado no hPanel e SITE_URL com o endereço HTTPS real do site. O servidor cria a tabela orders quando acessa o banco. Nunca coloque credenciais reais no GitHub ou variáveis VITE_.
4. Configure uma integração Checkout Pro do Mercado Pago. Informe token privado, ID da conta recebedora e assinatura secreta do webhook. Cadastre a URL `https://SEU-DOMINIO/api/mercadopago/webhook` para notificações de pagamentos.
5. Comece com MP_MODE=test, domínio e banco exclusivos de teste e materiais fictícios. SALES_ENABLED=false por padrão. Para testar, forneça todos os arquivos e credenciais de teste, então habilite SALES_ENABLED=true apenas no ambiente de teste. Não misture produção e testes. Antes de vender, valide pagamentos, estornos, webhook e downloads protegidos; finalize os materiais e use credenciais reais em produção.

## Checkout e entregáveis
O preço principal é R$ 29,90; extras de R$ 9,90, R$ 7,90, R$ 7,90 e R$ 6,90. O total máximo é R$ 62,50. Preços são calculados no servidor; se alterar, sincronize `server/catalog.js` e `src/offer.ts`. O webhook valida assinatura e consulta o pagamento; o retorno do checkout também consulta a API antes de liberar a compra. O acesso usa cookie privado do mesmo navegador. A recuperação por e-mail ou outro dispositivo ainda não está implementada.

O arquivo `materiais-pagos/kit-completo.pdf` ainda falta; os outros arquivos são modelos iniciais que precisam de revisão. Não habilite vendas até finalizar os materiais. Não publique o conteúdo pago em `public/` ou `dist/`. Pode definir MATERIALS_DIR com caminho privado persistente. `/admin` é uma lista simples dos últimos 100 pedidos, com usuário admin e senha forte de pelo menos 24 caracteres em ADMIN_PASSWORD. Deixe vazia para desabilitar. `/api/health` mostra se o checkout está configurado.

## Testes
`npm test` verifica preços das 16 combinações e IDs inválidos. `node --check server.js` valida sintaxe. Ainda é necessário instalar dependências, compilar e testar o aplicativo completo, MySQL e Mercado Pago em ambiente real.
