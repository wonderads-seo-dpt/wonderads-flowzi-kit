// A linha de baixo do Claude Code: em que cliente e em que site se está a trabalhar, e se há uma versão nova do kit.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { activo, pastaDe, nomeComercial, raiz } from './clientes.mjs';

// Só lê a cache que o novidades.mjs deixa ao abrir o Claude: a linha de baixo nunca vai à rede.
let versaoNova = '';
try {
  const { lerCache, maisRecente } = await import('./repositorio.mjs');
  let instalada = '';
  try { instalada = readFileSync(join(raiz, 'VERSAO'), 'utf8').trim(); } catch {}
  if (maisRecente(lerCache()?.versao, instalada)) versaoNova = ' · versão nova: /actualizar';
} catch {}

// O nível deste computador e, no nível equipa, se os scripts e a guarda são os da versão assinada.
let nivelTexto = '';
try {
  const { eGestor } = await import('./nivel.mjs');
  if (eGestor()) nivelTexto = ' · GESTOR';
  else {
    const { hash, MANIFESTO } = await import('./assinatura.mjs');
    const m = JSON.parse(readFileSync(join(raiz, MANIFESTO), 'utf8'));
    const alterado = Object.keys(m.ficheiros).some((f) => /^(scripts\/|\.claude\/hooks\/|\.claude\/settings\.json$)/.test(f)
      && (!existsSync(join(raiz, f)) || hash(join(raiz, f)) !== m.ficheiros[f]));
    if (alterado) nivelTexto = ' · KIT ALTERADO fora de uma versão assinada: /actualizar';
  }
} catch {}

const nome = activo();
if (!nome) {
  console.log(`Sem cliente activo · /comecar na primeira vez, /cliente depois${nivelTexto}${versaoNova}`);
} else {
  let onde = 'sem ligação · /wp-ligar, /shopify-ligar ou /github-ligar';
  const env = `${pastaDe(nome)}/.env`;
  if (existsSync(env)) {
    // Um valor por linha, como no wp.mjs: uma chave vazia nunca apanha a linha de baixo, e as aspas saem.
    const texto = readFileSync(env, 'utf8');
    const valor = (k) => (texto.match(new RegExp(`^[ \\t\\uFEFF]*${k}[ \\t]*=[ \\t]*["']?([^\\s"']+)`, 'm')) || [])[1];
    const url = valor('WP_URL');
    const plat = valor('PLATAFORMA');
    if (plat && !['shopify', 'github'].includes(plat) && valor('API_URL')) {
      let host = valor('API_URL'); try { host = new URL(host).host; } catch {}
      onde = `${plat} · ${host}`;
    } else if (valor('GITHUB_REPO')) {
      onde = `repositório GitHub, só por Pull Request · ${valor('GITHUB_REPO')}`;
    } else if (valor('SHOPIFY_LOJA')) {
      onde = `loja Shopify, só escondido · ${valor('SHOPIFY_LOJA')}`;
    } else if (url) {
      const { ambiente, identidade } = await import('./ambiente.mjs');
      const amb = ambiente(url, valor('WP_E_STAGING'), valor('WP_LIVE'));
      onde = `${amb === 'live' ? (nivelTexto === ' · GESTOR' ? 'SITE REAL' : 'SITE REAL, só rascunhos') : amb} · ${identidade(url)}`;
    }
  }
  console.log(`Cliente: ${nomeComercial(nome)} · ${onde}${nivelTexto}${versaoNova}`);
}
