# Comentário vira DM no Instagram (substituto do ManyChat)

Referência fixa deste projeto. Leia antes de qualquer passo. A cada etapa concluída, marque `[x]` e anote em "O que ficou configurado" os endereços, nomes de projeto e IDs públicos. **Nunca** escreva chaves, tokens ou senhas aqui.

## O sistema

- Next.js (App Router, TypeScript) publicado na Vercel, Postgres no Supabase, API do Instagram com login do Instagram (`graph.instagram.com`). Sem página do Facebook.
- Fluxo: alguém comenta uma palavra-chave num post/reel → recebe no direct uma primeira mensagem com botão → ao tocar, o sistema confere se a pessoa segue o perfil:
  - segue → recebe o link do material;
  - não segue → recebe pedido pra seguir, com botão pro perfil e botão "Já segui" (confere de novo).
- Depois de um tempo, quem não abriu o link recebe um lembrete.
- Painel com senha para criar, editar e pausar automações sem mexer em código.
- Tudo em plano grátis.

## Roteiro

- [x] **Etapa 1.** Criar o app na Meta (developers.facebook.com).
- [x] **Etapa 2.** Adicionar o usuário como testador do Instagram e pegar as credenciais do app do Instagram.
- [x] **Etapa 3.** Montar o banco no Supabase e o código do sistema.
- [x] **Etapa 4.** Publicar na Vercel e ligar o motor que envia as mensagens.
- [ ] **Etapa 5.** Ligar o sistema na Meta: webhook, login, conexão da conta e publicação do app.
- [ ] **Etapa 6.** Criar a primeira automação e testar com um comentário de verdade.

## Regras de trabalho

- O usuário não é programador. Uma coisa de cada vez: dizer exatamente onde clicar e esperar a confirmação antes de seguir.
- No console da Meta, pedir print a cada tela. As telas mudam e se parecem: conferir pelo print antes de mandar clicar.
- Se um app novo só mostrar login unificado e exigir portfólio empresarial, **não** usar o login do Facebook para contornar. Parar e explicar que este roteiro ainda não foi validado para o fluxo novo.
- Chave secreta, token e senha: o usuário cola direto no `.env`, que o Claude abre para ele. Nunca pedir isso no chat. O `.env` entra no `.gitignore` antes de qualquer commit.
- O que dá pra fazer pelo terminal, o Claude faz. O que só o usuário pode fazer (criar conta, clicar no console da Meta, aceitar convite no celular), o Claude explica passo a passo.
- Antes de dizer que algo funcionou, testar. Não perguntar se funcionou: verificar.

## Notas técnicas

- Este CLAUDE.md já está na pasta. `create-next-app` recusa pasta com arquivos que não conhece: na etapa 3, gerar o projeto numa subpasta temporária e mover para cá (ou montar à mão).

## O que ficou configurado

- Computador (2026-12-15): Node.js v26.13.1, npm 11.20.0, git 2.54.0. Nada a instalar.
- App na Meta (2026-12-15): nome "Rogven DM", caso de uso "Manage messaging & content on Instagram", sem portfólio empresarial conectado, e-mail de contato rogvenstudio@gmail.com. Não publicado. App ID: 1871712920511686.
- Bloqueio na etapa 2 (2026-12-15): o caso de uso do Instagram só oferece "API setup with Unified login" (exige portfólio empresarial) ou "API setup with Facebook login". Não existe mais a opção antiga de login do Instagram sem portfólio. Parado, aguardando decisão do usuário. Pelo guia da etapa 1 enviado pelo usuário, aparecer só "Unified login" = parar; mesmo selecionando portfólio na criação, a Meta exige portfólio nessa configuração. Ainda não confirmado: se o perfil do Facebook logado é o que tem acesso ao Instagram.
- Pesquisa do fluxo novo (2026-12-15, guia de migração da Meta): apps novos não podem mais usar "Instagram API with Instagram Login". O Unified login usa graph.facebook.com (não graph.instagram.com) e um token de usuário de sistema do portfólio; exige portfólio e dispensa Página do Facebook. Para uso só na própria conta, Standard Access e modo de desenvolvimento bastam (testador do Instagram + "Generate token"), sem verificação de empresa nem App Review. Suporta webhook de comentários e mensagens. Não confirmado nas docs: botões na DM e checar se a pessoa segue o perfil.
- Decisão (2026-12-15): seguir com o Unified login. Portfólio "Rogven Studio" conectado ao app. Perfil do Facebook logado confirmado como o que tem acesso ao Instagram. Token: System-user access token (SUAT), sem expiração. Antes de escrever o sistema todo, testar na prática botões na DM e checagem de quem segue.
- Testador (2026-12-15): conta do Instagram rogven.studio, ID 17841400676054110, convite aceito em instagram.com/accounts/manage_access (aba "Convites de teste"; o app do celular não mostra essa aba). `.env` e `.gitignore` criados.
- Token (2026-12-15): configuração "API do Instagram (Início de sessão unificado)" criada; o asset rogven.studio está no portfólio "ROGGER SANTTOS" (o app é do "Rogven Studio"). Token salvo em `.env` (IG_ACCESS_TOKEN) e testado: GET graph.facebook.com/{IG_USER_ID} responde rogven.studio; /me = "Rogven DM System User". Ler conversas funciona. Perfil do usuário (is_user_follow_business) retorna "#230 User consent is required" para quem não interagiu agora: só dá pra validar com um DM/botão de verdade (etapa 6). App Secret ainda não pego (necessário para assinar webhook, etapa 5).
- Etapa 3 (2026-12-15): banco no projeto Supabase existente "ROGVEN Studio" (ref mhcntjyfbnkmkymnowno, https://mhcntjyfbnkmkymnowno.supabase.co), porque o plano grátis já tinha 2 projetos ativos. Tabelas com prefixo `dm_` (dm_automations, dm_leads), porque já existe uma `leads` desse projeto; não mexer nela. Esquema em `supabase/schema.sql`. Código Next.js 16 montado; rotas: /admin (painel), /api/webhook, /api/cron (lembrete, Bearer CRON_SECRET), /l/[id] (link rastreado). Teste de ponta a ponta com o banco real passou (automação, lead, link rastreado, painel com e sem login, cron). Ainda não testados: botões na DM e checagem de quem segue (etapa 6).
- Etapa 4 (2026-12-15): Vercel, time "Rogger" (rogger5), projeto "rogven-dm", plano grátis (5 de 200 projetos usados). Endereço: https://rogven-dm.vercel.app (painel em /admin). Variáveis de ambiente enviadas do `.env` (para reenviar, usar `printf '%s' valor | vercel env add NOME --environment production --force` no Bash; pelo PowerShell deu problema). Motor de lembretes: Vercel Schedules "lembretes", a cada 15 min (o plano grátis exige jitter de 15 min, então 10 min é recusado), chama /api/cron com Bearer CRON_SECRET. Testado em produção: verificação do webhook, cron e painel com senha. Falta na etapa 5: META_APP_SECRET no `.env` e na Vercel.
- Etapa 5 (2026-12-15): META_APP_SECRET no `.env` e na Vercel (assinatura testada). Webhook salvo no caso de uso Instagram: https://rogven-dm.vercel.app/api/webhook, campos `comments` e `messaging_postbacks` (v27.0). Conta rogven.studio inscrita via POST /{IG_USER_ID}/subscribed_apps (confirmado). CRON_SECRET foi trocado depois de aparecer num print. Falta: publicar o app (modo ao vivo).

- Recuperação (2026-12-23): código recuperado do deployment de produção da Vercel (A75Paj34e8NPKFZAsKMCYBGHniUJ) e guardado no GitHub privado rogvenstudio/rogven-dm. Build e teste da palavra-chave passaram localmente. Próximos passos decididos pelo Rogger: passar as contas ROGVEN para rogvenstudio@gmail.com (exceto Instagram; domínio rogven.pt fica na conta WebTuga da ADEFE) e adicionar recuperação de palavra-passe ao /admin com esse e-mail.
