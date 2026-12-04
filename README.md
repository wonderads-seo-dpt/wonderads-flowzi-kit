# Kit WonderAds

O kit do Claude Code com que a equipa da WonderAds faz páginas e artigos em WordPress (Elementor ou blocos), lojas Shopify, sites em código no GitHub e, com `/plataforma`, noutras plataformas. Traz as regras da agência, as skills, os scripts e um WordPress de treino.

<p align="center">
  <a href="https://claude.ai/artifact/GdgJR6a4fD7rtQ7iMTd71f"><b>👉 Abrir o guia de instalação passo a passo</b></a><br>
  <sub><kbd>Ctrl</kbd> + clique (<kbd>Cmd</kbd> no Mac) para abrir num separador novo.</sub><br>
  <sub>Escolhem Windows ou Mac, primeira vez ou versão antiga, e copiam os comandos. O mesmo guia vem dentro do zip: <code>COMECE-AQUI.html</code>.</sub>
</p>

---

## 1 · Descarregar

Em **[Releases](https://github.com/wonderads-seo-dpt/wonderads-flowzi-kit/releases/latest)**, na secção **Assets**, descarregar o `flowzi-wonderads-kit-<versão>.zip`. Fica na pasta de transferências do browser, que se chama **Transferências** ou **Downloads** conforme a língua do sistema (no Chrome, `Ctrl+J` / `Cmd+Shift+J` mostra-a).

Extrair para a **pasta pessoal** (`C:\Users\<nome>` no Windows, a pasta com o vosso nome no Mac). Nunca no OneDrive nem no iCloud.

## 2 · Instalar

<details open>
<summary><b>Windows</b></summary>

1. Abrir a pasta do kit e, dentro dela, a pasta **`instalar`**.
2. Clicar na **barra de endereço** do Explorador (onde aparece o caminho), apagar o que lá está, colar isto e carregar em **Enter**:

   ```
   powershell -ExecutionPolicy Bypass -File instalar-windows.ps1
   ```

3. O instalador vê o que falta e instala só isso: Git, Node.js, Claude Code e, se quiserem, o VS Code. Se o Windows pedir autorização, digam que sim.
4. À pergunta **«Já tinha o kit noutra pasta?»**, responder `n` (ou `s`, se vierem de uma versão antiga: ver abaixo).
5. No fim, a verificação deve dizer **Tudo pronto**.

</details>

<details>
<summary><b>Mac</b></summary>

1. Abrir o **Terminal** (Cmd + espaço, escrever Terminal, Enter).
2. Escrever `bash ` (com um espaço no fim), **arrastar** para a janela o ficheiro `instalar/instalar-mac.command` do kit e carregar em **Enter**.
3. O instalador vê o que falta e instala só isso: ferramentas da Apple com o Git, Node.js, Claude Code e, se quiserem, o VS Code. Se pedir a password do Mac, ela não aparece enquanto se escreve (é normal).
4. À pergunta **«Já tinha o kit noutra pasta?»**, responder `n` (ou `s`, se vierem de uma versão antiga: ver abaixo).
5. No fim, a verificação deve dizer **Tudo pronto**.

</details>

## 3 · Começar

1. Abrir o **VS Code** → **File → Open Folder** → a pasta do kit.
2. **Terminal → New Terminal** e escrever:

   ```
   claude
   ```

   Na primeira vez abre-se o browser para entrar com a conta da WonderAds.
3. Dentro do Claude, escrever:

   ```
   /comecar
   ```

   O Claude confirma o computador, explica a pasta e pergunta onde querem trabalhar.

---

## Já tenho uma versão antiga

**Tentem sempre primeiro o `/actualizar`**: abrir no VS Code a pasta **que já têm**, escrever `claude` e, dentro do Claude:

```
/actualizar
```

Se disser «Kit actualizado», está feito: os clientes ficam como estão.

**Se der erro** (por exemplo nas versões de 30/10/2026 ou anteriores), a versão nova fica numa pasta ao lado:

1. Descarregar e extrair a versão nova **numa pasta ao lado**, com outro nome (por exemplo `kit-wonderads-novo`). Não apagar a antiga.
2. Na pasta **nova**, correr o instalador (passo 2) e, à pergunta **«Já tinha o kit noutra pasta?»**, responder `s` e **arrastar a pasta antiga** para a janela.
3. Abrir a pasta **nova** no VS Code, `claude`, e `/cliente`: devem aparecer todos os clientes. Daqui em diante trabalha-se na pasta nova.

O instalador copia só o que é vosso: a pasta `clientes`, o cliente activo, a chave da Pixabay e as skills próprias de clientes. A pasta antiga não muda. Sem o instalador, dentro da pasta nova:

```
node scripts/migrar.mjs "CAMINHO-DA-PASTA-ANTIGA"
```

## Se algo correr mal

No Claude, escrever `/comecar`: a verificação diz o que está mal e o que fazer. Os erros mais comuns do Windows estão no `LEIA-ME.md`, dentro do kit.

---

## Propor melhorias

No Claude, `/contribuir`: o Claude escreve convosco a proposta e faz um zip sem passwords nem nada dos clientes, que se envia a um gestor. Uma ideia sem ficheiros também conta: abrir uma [Issue](https://github.com/wonderads-seo-dpt/wonderads-flowzi-kit/issues/new?template=proposta.md).

## Regras deste repositório

- Nunca pôr aqui `.env`, passwords de aplicação, chaves (Shopify, Pixabay, GitHub) nem tokens.
- Nunca pôr dados de clientes: páginas, textos, fotografias, nomes, endereços de staging.
- O `main` é sempre igual à última versão assinada. `MANIFESTO.json`, `ASSINATURA` e `VERSAO` são a assinatura da versão e não se alteram à mão.
