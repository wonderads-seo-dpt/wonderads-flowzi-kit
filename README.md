# Kit WonderAds

O kit do Claude Code com que a equipa da WonderAds faz páginas e artigos em WordPress (Elementor ou blocos), lojas Shopify, sites em código no GitHub e, com `/plataforma`, noutras plataformas. Traz as regras da agência, as skills, os scripts e um WordPress de treino. Este repositório é o sítio oficial do kit. Cada versão sai aqui, assinada pela WonderAds, e é aqui que se propõem melhorias.

## Instalar

1. Em [Releases](https://github.com/wonderads-seo-dpt/wonderads-flowzi-kit/releases), abrir a versão de cima e descarregar o `flowzi-wonderads-kit-<versão>.zip`, em Assets. (O nome técnico do zip fica assim, para as instalações antigas o encontrarem.)
2. Extrair para a pasta pessoal (`C:\Users\<nome>` ou `~`). Nunca no OneDrive nem no iCloud.
3. Abrir **`COMECE-AQUI.html`** (duplo clique). Pergunta se é Windows ou Mac e se é a primeira vez ou se já há uma versão antiga, e mostra os passos com os comandos prontos a copiar.

Resumo: o instalador da pasta `instalar/` instala o que falta (Git, Node.js, Claude Code, VS Code) e, se houver uma pasta antiga do kit, traz os clientes dela. Depois abre-se a pasta no VS Code, escreve-se `claude` e `/comecar`.

## Já tenho uma versão antiga

- **Se o `/actualizar` funcionar:** no Claude, `/actualizar`. Os clientes ficam como estão.
- **Se não funcionar** (versões muito antigas): instalar a versão nova **numa pasta ao lado** e, quando o instalador perguntar «Já tinha o kit noutra pasta?», arrastar a pasta antiga. Ele copia os clientes, o cliente activo, a chave da Pixabay e as skills de clientes. A pasta antiga não muda. Sem o instalador: na pasta nova, `node scripts/migrar.mjs "<pasta antiga>"`.

> **Versão 2026.10.30 ou anterior:** essas versões não conhecem a assinatura da WonderAds e o `/actualizar` recusa. Usar o caminho «pasta ao lado».

## Níveis de acesso

| | Equipa (o normal) | Gestor |
|---|---|---|
| Rascunhos, páginas escondidas na Shopify, Pull Requests no GitHub | sim | sim |
| Alterar páginas publicadas, publicar e despublicar (WordPress e Shopify) | não | sim |
| Mudar o kit | não | sim |
| Apagar no WordPress, merge no GitHub, ver passwords dos clientes | ninguém | ninguém |

O nível gestor é uma credencial assinada pela WonderAds e presa a um computador. Para a pedir: `node scripts/nivel.mjs --identificador` e enviar o código a um gestor.

## Propor melhorias

Um script que poupa tempo, uma skill que serve vários clientes, uma regra que evita um erro: no Claude, `/contribuir`. O Claude escreve convosco a proposta e faz um zip sem passwords nem nada dos clientes, que se envia a um gestor. Uma ideia sem ficheiros também conta: abrir uma [Issue](https://github.com/wonderads-seo-dpt/wonderads-flowzi-kit/issues/new?template=proposta.md).

A WonderAds revê, testa em Windows e em Mac e, se entrar, sai numa versão nova assinada. Todos a recebem com `/actualizar`.

## Regras

- Nunca pôr aqui `.env`, passwords de aplicação, chaves (Shopify, Pixabay, GitHub) nem tokens.
- Nunca pôr dados de clientes: páginas, textos, fotografias, nomes, endereços de staging.
- O `main` é sempre igual à última versão assinada: depois de juntar alterações, publica-se logo uma versão com `node scripts/assinar.mjs` (só no computador que tem a chave).
- `MANIFESTO.json`, `ASSINATURA` e `VERSAO` são a assinatura da versão. Não se alteram à mão.

## O que há neste repositório

O `main` tem o kit tal como sai no zip, mais o que só existe aqui: este `README.md`, os modelos em `.github/` e o `.gitattributes`.
