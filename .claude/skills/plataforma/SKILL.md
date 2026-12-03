---
name: plataforma
description: >
  Estuda a plataforma do site de um cliente que o kit ainda não conhece (Wix, Webflow, Squarespace,
  HubSpot, Framer, Ghost, Joomla, Drupal, PrestaShop, um CMS próprio...): descobre o que é, pesquisa se
  tem API e como se liga, decide a forma de trabalhar (conector por API, repositório, ou só pelo Claude
  no Chrome) e grava o que aprendeu para a próxima vez. Gatilhos: "o site é em Wix", "não sei em que
  está feito", "plataforma nova", "não conseguimos trabalhar neste site", "/plataforma".
---

# Uma plataforma nova

Cada plataforma estuda-se **uma vez**. O que se aprende fica em `plataformas/<nome>.md` e serve para todos os clientes seguintes. O que é próprio deste cliente fica em `clientes/<cliente>/plataforma.md`.

## 1 · Que plataforma é

1. Pedir o endereço do site, se ainda não estiver na ficha do cliente.
2. Ler a página pública, só a ler: a meta `generator`, os cabeçalhos (`x-powered-by`, `server`), os endereços dos ficheiros (`/wp-content/`, `cdn.shopify.com`, `static.wixstatic.com`, `website-files.com` (Webflow), `squarespace-cdn.com`, `hs-sites`/`hubspot`, `framerusercontent.com`, `/ghost/`...). Dizer à pessoa o que se encontrou e com que certeza.
3. Já conhecida? WordPress → `/wp-ligar` · Shopify → `/shopify-ligar` · site em código num repositório → `/github-ligar`. Nesse caso, parar aqui.
4. Ver se já existe `plataformas/<nome>.md`. Se existir e tiver menos de seis meses, usá-lo e saltar para o passo 4. Se for mais antigo, confirmar na pesquisa o que pode ter mudado.

## 2 · Pesquisar, nas fontes oficiais

Com a pesquisa na web (modo `extended` se a primeira volta vier fraca), responder a estas perguntas. Cada resposta leva a ligação da documentação oficial e a data:

| Pergunta | Porquê |
|---|---|
| Há uma API para páginas, artigos (blog) e imagens? Qual (REST, GraphQL)? | Sem API de conteúdo, só há browser |
| Consegue criar **rascunhos** ou conteúdo escondido, sem publicar? | É a regra 5: o kit nunca publica |
| Como se autentica (chave de API, token, OAuth, app)? Dá para limitar as permissões só ao conteúdo? | A chave fica num computador da agência: quanto menos abrir, melhor |
| Que plano da plataforma é preciso para ter a API? Tem custo? | Muitos só dão API em planos pagos |
| Limites de pedidos, versões da API, o que está em fim de vida | Para o conector não partir |
| O conteúdo é um construtor visual (blocos ou secções) ou texto rico? | Decide se uma página com desenho se faz por API ou só texto |
| O site está num repositório (exporta código, Git, headless)? | Aí é `/github-ligar` |

Não inventar: o que a documentação não disser fica «não encontrei». Fóruns e artigos de terceiros só confirmam, não substituem a documentação oficial.

## 3 · Decidir a forma de trabalhar

| Resultado | Forma | Quem |
|---|---|---|
| API com rascunhos e permissões só de conteúdo | **Conector por API**, como o da Shopify: lista fechada de operações, tudo em rascunho, cópia antes de alterar | O conector faz-se no nível **gestor** (é mudar o kit). Depois, toda a equipa o usa |
| API sem rascunhos (só publica) | **Browser**, como abaixo. Um conector só no nível gestor, com `--confirmo` e o sim da pessoa em cada gravação | Gestor |
| O site está num repositório Git | `/github-ligar` | Todos |
| Sem API, ou API só para dados (formulários, loja) | **Claude no Chrome**, como abaixo | Todos |

**Pelo Claude no Chrome** (a extensão, com a sessão de quem está ao computador):
- **Nível equipa:** só ler e mostrar. O Claude estuda o editor e o desenho do site e prepara a página em `clientes/<cliente>/paginas/<nome>.md`: estrutura, textos, textos alternativos, título e descrição para o Google. A pessoa cola-a no editor e guarda em rascunho.
- **Nível gestor:** também pode preencher o editor da plataforma e **guardar como rascunho**, sem perguntar. Nunca carregar em Publicar, Actualizar uma página publicada, Apagar, nem entrar em definições, utilizadores, domínios, faturação ou integrações.
- Em qualquer nível, nunca escrever passwords no browser nem fazer login pela pessoa: é ela que entra.

## 4 · Gravar o que se aprendeu

1. `plataformas/<nome>.md`, para todos (criar ou actualizar):

```
# <Plataforma>
Estudado em <data> por <quem> · documentação: <ligações oficiais>

## API
<há ou não; REST/GraphQL; páginas, artigos, imagens; rascunhos sim/não>
## Autenticação e permissões mínimas
<como se cria a chave; que permissões pedir; plano necessário>
## Forma de trabalhar no kit
<conector / repositório / browser> · conector: scripts/<nome>.mjs (se existir)
## Cuidados
<limites, armadilhas do editor, o que parte ao guardar>
```

2. `clientes/<cliente>/plataforma.md`: o plano deste cliente, quem é o dono da conta, o que ficou combinado. Na ficha `clientes/<cliente>/CLAUDE.md`, preencher «Plataforma» e «Builder».
3. Mostrar à pessoa um resumo em cinco linhas: o que é, se há API, a forma escolhida, o que é preciso do cliente (plano, chave, acesso) e o passo seguinte.

## 5 · Ligar (só se houver conector)

A chave grava-a a pessoa, num terminal à parte, como nas outras plataformas:

```
node scripts/ligacao.mjs --plataforma <nome>
```

Pede o endereço base da API e a chave, e grava no `.env` do cliente (`PLATAFORMA`, `API_URL`, `API_CHAVE`). Nunca pedir a chave no chat.

**Fazer o conector (nível gestor).** `scripts/<nome>.mjs`, no modelo do `scripts/shopify.mjs`:
- lê a ligação só do `.env` do cliente activo;
- envia pedidos só para o `API_URL` gravado, sem seguir redireccionamentos;
- tem uma lista fechada das operações (ler, criar e alterar rascunhos, subir imagens), sem apagar nem publicar;
- só altera o que ainda está em rascunho;
- guarda uma cópia em `copias/` antes de cada alteração.

Depois, uma skill `<nome>-pagina` explica o formato das páginas. Testar num cliente de treino ou numa página de teste antes de usar num cliente. No fim, propor com `/contribuir` ou incluir na versão seguinte assinada.

## Nunca

- Criar contas, aceitar termos ou ligar integrações na plataforma pelo cliente. Isso faz-o o dono da conta.
- Usar APIs não oficiais, extrair dados de painéis com scripts ou contornar limites e captchas.
- Guardar chaves fora do `.env` do cliente.
