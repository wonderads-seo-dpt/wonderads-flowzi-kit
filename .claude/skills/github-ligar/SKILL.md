---
name: github-ligar
description: >
  Liga o cliente activo ao repositório GitHub do site dele (um site em código: HTML, Astro, Next.js,
  Hugo, Jekyll...), em segurança: um token só desse repositório, gravado sem passar pelo chat, e um
  reconhecimento só de leitura (tipo de site, onde estão as páginas e os artigos, como se publica, se o
  ramo principal está protegido). Usar antes do primeiro trabalho num cliente com o site no GitHub.
  Gatilhos: "o site está no GitHub", "liga ao repositório", "site em Astro/Next", "/github-ligar".
---

# Ligar o cliente ao repositório GitHub

## Como o kit trabalha num repositório

- O kit tem uma cópia do repositório em `clientes/<cliente>/repo/` (fica fora do git do kit).
- Cada trabalho faz-se num ramo `kit/<data>-<nome>`, feito a partir do ramo principal actualizado.
- A entrega é um **Pull Request em rascunho**. O ramo principal não muda e o site também não.
- **O merge é a publicação, e é sempre de uma pessoa, no GitHub.** O kit nunca faz merge, nunca grava no ramo principal e nunca força. A guarda bloqueia `git push`, `git merge` e `gh pr merge` feitos à mão.

## Antes

Correr `node scripts/estado.mjs`. Se já mostrar `repositório GitHub, só por Pull Request · <dono/repo>`, o cliente já está ligado: correr só o passo 3.

## 1 · O token, só deste repositório

Quem tem acesso ao repositório (alguém da agência ou do cliente) cria um token **fine-grained**. Os tokens clássicos (`ghp_...`) abrem todos os repositórios da conta e o kit recusa-os. Passar à pessoa este texto:

```
1. github.com → foto → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token.
2. Nome: Kit WonderAds · <cliente>. Validade: 90 dias (ou a que a equipa usar).
3. Resource owner: a conta ou a organização dona do repositório.
4. Repository access: "Only select repositories" → só o repositório do site.
5. Permissions → Repository permissions:
     Contents: Read and write
     Pull requests: Read and write
     (Metadata: Read-only vem sozinho.) Mais nada: sem Workflows, sem Administration.
6. Generate token e copiar (começa por github_pat_; o GitHub só o mostra uma vez).
```

Numa organização, o token pode ficar "pendente" até um administrador o aprovar (Settings da organização → Personal access tokens).

## 2 · Gravar a ligação, num terminal à parte

```
1. Abrir um terminal novo na mesma pasta (no VS Code, o botão + do painel do terminal).
2. Nesse terminal, não na caixa do Claude:  node scripts/ligacao.mjs
3. Endereço: o do repositório, github.com/dono/repositorio.
4. Token (não aparece enquanto se cola; é normal).
5. Voltar aqui com "feito".
```

**Nunca pedir que cole o token no chat.** Se o colar, apagá-lo no GitHub (Settings → Fine-grained tokens → Delete), criar outro e voltar a gravar.

## 3 · Reconhecimento, só leitura

Correr `node scripts/github-ligar.mjs`. Clona o repositório em `clientes/<cliente>/repo/`, não muda nada no GitHub e grava o resumo em `clientes/<cliente>/levantamento.md`. Explicar cada alerta:

| Alerta | O que dizer |
|---|---|
| O GitHub recusou a chave (401) | O token expirou, foi apagado ou foi mal copiado. Criar outro (passo 1) |
| O GitHub recusou o pedido (403/404) | O token não tem acesso a este repositório, ou está pendente de aprovação na organização |
| Ramo principal não protegido | O kit nunca grava lá, mas pedir a quem gere o repositório para o proteger: Settings → Branches (ou Rules) → exigir Pull Request |
| Repositório público | Os ramos e os Pull Requests vêem-se na internet antes do merge |
| Não encontrei as páginas | Ver a estrutura com a pessoa antes de escrever |

## 4 · Estudar o site antes do primeiro trabalho

Ler, sem mudar nada:

1. O `README` e o `package.json` (scripts `dev` e `build`), para saber como o site se constrói.
2. Duas ou três páginas e um artigo que já existam, do mesmo tipo do que se vai fazer: onde vivem, como se chamam os ficheiros, o que levam no topo (frontmatter: título, descrição, data, imagem), que componentes e esquemas (layouts) usam, onde ficam as imagens.
3. A configuração de conteúdos, se houver (`src/content.config.ts`, `src/content/config.ts`, `contentlayer`, `_config.yml`): os campos obrigatórios de cada tipo.

Escrever um resumo curto em `clientes/<cliente>/CLAUDE.md` (Plataforma: GitHub; Builder: o tipo de site), numa secção «O repositório»: onde vão as páginas, onde vão os artigos, onde vão as imagens, os campos do topo de cada tipo e o comando de pré-visualização. Gravar só depois de a pessoa confirmar.

## 5 · A marca

Abrir o site público e ler as cores dos botões, dos títulos e do texto e os tipos de letra; confirmar no código (variáveis CSS, `tailwind.config`, tema). Propor os valores para `clientes/<cliente>/marca.json` e para a ficha do cliente; gravar só depois de a pessoa confirmar.

## Nunca

- Usar a sessão do `gh` ou a password do git deste computador para mexer no repositório: só os scripts, com o token do cliente.
- Pedir um token com mais permissões do que Contents e Pull requests.
- Mexer na protecção de ramos, nos automatismos (`.github/`), nos segredos ou nas definições do repositório.
