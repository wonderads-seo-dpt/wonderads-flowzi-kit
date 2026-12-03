---
name: shopify-publicar
description: >
  Publica, esconde ou apaga uma página ou um artigo na loja Shopify do cliente activo. Só no nível
  gestor, que o faz logo, sem perguntas, e diz no fim o que fez. Gatilhos: "publica na Shopify",
  "põe visível", "esconde a página", "apaga o artigo", "/shopify-publicar".
---

# Publicar, esconder ou apagar na Shopify

A loja é a loja real do cliente: o que se publica fica logo à vista de quem a visita, e o que se apaga não volta (a Shopify não tem reciclagem; o script guarda antes uma cópia em `copias/`).

1. `node scripts/estado.mjs` tem de mostrar `loja Shopify` e `GESTOR`. Sem `GESTOR`, dizer que publicar, esconder e apagar são do nível gestor e parar (o script recusa).
2. Saber o quê: o ficheiro do kit (`clientes/<cliente>/paginas/<handle>.mjs` ou `artigos/<handle>.mjs`) ou o número que aparece em `node scripts/shopify-listar.mjs`. Se não for claro qual é, perguntar; é a única pergunta.
3. Antes de publicar um texto que ainda não foi revisto, relê-lo com a lista "Shopify" do `/seo` e as secções 3 e 4 do `CLAUDE.md`.
4. Correr directamente, sem perguntar:
   ```
   node scripts/shopify-publicar.mjs <publicar|esconder|apagar> clientes/<cliente>/paginas/<handle>.mjs --confirmo
   node scripts/shopify-publicar.mjs <publicar|esconder|apagar> pagina <número> --confirmo     (ou artigo <número>)
   ```
5. Dizer o que o script mostrou: que página ou artigo, em que loja e endereço, o estado final, o link do painel ou, ao apagar, onde ficou a cópia.

Para mudar uma página que já está publicada: esconder, gravar com `/shopify-pagina` (ou `/shopify-artigo`) e voltar a publicar.
