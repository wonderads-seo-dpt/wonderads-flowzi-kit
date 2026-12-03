---
name: github-pagina
description: >
  Escreve ou altera uma página ou um artigo num site em código do cliente activo (repositório GitHub:
  HTML, Astro, Next.js, Hugo, Jekyll...), seguindo as convenções que o site já usa, e entrega-o num
  ramo kit/... com um Pull Request em rascunho. O site só muda quando uma pessoa fizer o merge.
  Gatilhos: "página no GitHub", "artigo no site em Astro", "muda a página do repositório",
  "faz o Pull Request", "/github-pagina".
---

# Página ou artigo num site em código (GitHub)

## Antes de escrever

1. `node scripts/estado.mjs` tem de mostrar `repositório GitHub, só por Pull Request`. Se não, usar `/github-ligar` e parar.
2. Ler `clientes/<cliente>/CLAUDE.md` (a secção «O repositório» diz onde vai cada coisa) e `marca.json`. Os factos vêm só do que estiver escrito. O resto fica `[por confirmar]`.
3. Se o pedido vier em duas linhas soltas, fazer primeiro as perguntas do `/wp-briefing`, que servem igual.
4. Ler a checklist do `/seo` do tipo da página (`home.md`, `servico-patologia.md` ou `artigo.md`) antes de escrever. Voltar a lê-la antes de entregar.

## 1 · Começar o trabalho

```
node scripts/github-ramo.mjs <nome-curto>        ex.: pagina-implantes, artigo-sono
```

O comando actualiza a cópia e cria o ramo `kit/<data>-<nome>` a partir do ramo principal. Se esse trabalho já existir, retoma-o. `node scripts/github-ramo.mjs` sem nome mostra os trabalhos do kit e o estado dos Pull Requests.

## 2 · Escrever, à maneira do site

Escrever directamente em `clientes/<cliente>/repo/`, com as ferramentas de ficheiros.

- **Copiar o padrão, não inventar outro.** Abrir uma página ou um artigo do mesmo tipo e seguir a mesma pasta, o mesmo formato (`.md`, `.mdx`, `.astro`, `.html`...), os mesmos campos no topo e os mesmos componentes e layouts. Não acrescentar bibliotecas, componentes novos de raiz nem CSS solto quando o site já tem um componente que serve. É a regra dos «widgets reais» do kit, aplicada ao código.
- **O endereço** é o nome do ficheiro ou o campo `slug`: curto, em minúsculas, sem acentos, com a palavra-chave.
- **Título e descrição para o Google:** nos campos que o site já usa (`title`, `description`, `seo`...). Título com 50 a 60 caracteres e descrição com 140 a 155. Sem esses campos, dizer à pessoa e não inventar a forma de os pôr.
- **Um só `h1`.** Em muitos layouts o título do topo já é o `h1`: o texto começa então em `##` (h2).
- **Imagens** em `clientes/<cliente>/imagens/` (as aprovadas) copiam-se para a pasta de imagens do site. Comprimidas (WebP, até 1 600 px de largura, menos de 400 KB). Todas com texto alternativo escrito para quem não vê a imagem. Antes de copiar, ver se a imagem já existe no repositório.
- **Dados estruturados (schema):** pela forma que o site já usa. Se não tiver nenhuma, propor à pessoa onde pôr o JSON-LD antes de mexer em layouts partilhados.
- **Telefones com `*` ou `**`** e as notas da rede fixa e da rede móvel. **Botões de conversão com `id`**, como em todas as páginas do kit (regra 11).
- **Ligações internas:** três a seis, para páginas que existam no repositório (confirmar o caminho).

## 3 · O que não se faz sem a pessoa

O `github-enviar.mjs` recusa algumas coisas sozinho: segredos, `.github/`, configuração de domínio ou de alojamento, e ficheiros com mais de 5 MB. Além disso, só com o sim da pessoa nesta conversa:

- Mudar componentes, layouts, estilos globais, o menu ou o rodapé: afectam o site inteiro. Dizer que páginas mudam.
- Mudar `package.json`, ficheiros de lock ou de configuração (o Pull Request assinala-os para quem revê).
- **Apagar ou mudar o nome** de uma página ou de um artigo: o endereço antigo deixa de funcionar. Propor um redireccionamento.
- Correr `npm install` ou `npm run dev` para pré-visualizar: instala e corre código do repositório neste computador.

## 4 · Ver antes de entregar

- Reler o texto com as secções 3 e 4 do `CLAUDE.md` (português de Portugal, números, sem travessões a ligar orações) e com a checklist do `/seo`.
- `git -C clientes/<cliente>/repo status` e `git -C clientes/<cliente>/repo diff`: só devem aparecer os ficheiros deste trabalho.
- Se a pessoa autorizou, pré-visualizar no computador (`npm run dev` dentro da cópia) e ver no navegador em computador e em telemóvel. Se não autorizou, a verificação faz-se na pré-visualização do alojamento, depois de entregar.

## 5 · Entregar

```
node scripts/github-enviar.mjs "Página de implantes nova"
```

O comando grava as alterações no ramo, envia o ramo para o GitHub e abre (ou actualiza) um Pull Request em rascunho, com a lista de ficheiros e a checklist do merge. Para mudar alguma coisa depois da revisão, escrever no mesmo ramo e voltar a correr o mesmo comando: o Pull Request actualiza-se.

Na entrega, dizer à pessoa:

- O endereço do Pull Request. Se o alojamento faz pré-visualizações (Vercel, Netlify, Cloudflare), dizer que a ligação aparece no Pull Request daqui a uns minutos.
- O que ficou `[por confirmar]` e o que a checklist do `/seo` deixou por fazer.
- **O site só muda quando alguém fizer o merge no GitHub.** O kit não o faz. Se o Pull Request estiver em rascunho, primeiro carrega-se em «Ready for review».

## Nunca

- Fazer `git push`, `git merge`, `git rebase` ou `gh pr merge` à mão. A guarda bloqueia-os. A entrega é só pelo `github-enviar.mjs`.
- Escrever no ramo principal, mesmo que a pessoa o peça. Explicar que o merge do Pull Request faz isso, e que é ela que o faz no GitHub.
- Escrever chaves, passwords ou tokens em ficheiros do repositório. Se o site precisar de um segredo, quem gere o repositório põe-no no alojamento.
