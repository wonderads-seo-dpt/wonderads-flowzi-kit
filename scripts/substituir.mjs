// SÓ NO NÍVEL GESTOR (scripts/nivel.mjs): no nível equipa recusa logo.
//
// Passa um rascunho já aprovado para cima de uma página ou artigo PUBLICADO, no cliente activo.
// Copia só o conteúdo (Elementor ou blocos). O título, o endereço, o estado, a imagem de destaque e o SEO ficam.
// Antes de gravar guarda a página publicada em clientes/<cliente>/copias/, e com --repor volta-se atrás.
// Nunca publica páginas novas, nunca apaga, nunca mexe em mais nada.
//
// uso: node scripts/substituir.mjs <rascunho> <publicada>              mostra o que vai acontecer (não grava)
//      node scripts/substituir.mjs <rascunho> <publicada> --confirmo   grava (só depois do sim da pessoa)
//      node scripts/substituir.mjs --repor <copia.json>                mostra o que se repõe
//      node scripts/substituir.mjs --repor <copia.json> --confirmo     repõe a cópia guardada
import { readFileSync } from 'node:fs';
import { wp, exigirLigacao, site, cliente, ambiente, paginaEmEdicao, modeloEmEdicao, guardarCopia, lerElementor, contar, indice } from './wp.mjs';
import { identidade } from './ambiente.mjs';
import { exigirGestor } from './nivel.mjs';

exigirGestor('passar um rascunho para cima de uma página publicada');
exigirLigacao();
const args = process.argv.slice(2);
const confirmo = args.includes('--confirmo');
const repor = args.includes('--repor');
const pos = args.filter((a) => !a.startsWith('--'));

// Depois do primeiro pedido ao site, sai-se sem process.exit (no Windows, com ligações abertas, o Node rebenta).
const PARAR = new Error('parar');
let rede = false;
const sair = (m) => { console.error(`\n  ${m}\n`); if (!rede) process.exit(1); process.exitCode = 1; throw PARAR; };
if (repor ? pos.length !== 1 : pos.length !== 2) {
  sair('uso: node scripts/substituir.mjs <rascunho> <publicada> [--confirmo]\n       node scripts/substituir.mjs --repor <copia.json> [--confirmo]');
}

const onde = ambiente();
if (!['live', 'staging', 'local', 'treino'].includes(onde)) {
  sair(`Parei: ${identidade(site)} não está confirmado (${onde}). Ligar o cliente com node scripts/ligacao.mjs e confirmar o site.`);
}

// Gravação própria, fora da tranca do kit (que só deixa escrever rascunhos). Só se usa aqui, para a página escolhida.
rede = true;
await indice();
const auth = 'Basic ' + Buffer.from(`${process.env.WP_USER}:${process.env.WP_APP_PASSWORD}`).toString('base64');
let forma = null;
async function gravar(rota, id, corpo) {
  if (!forma) {
    const r = await fetch(`${site}/wp-json/`, { redirect: 'manual', headers: { Accept: 'application/json' } });
    forma = r.ok ? 'wp-json' : 'rest_route';
  }
  const url = forma === 'wp-json' ? `${site}/wp-json/wp/v2/${rota}/${id}` : `${site}/?rest_route=/wp/v2/${rota}/${id}`;
  const r = await fetch(url, {
    method: 'POST', redirect: 'manual',
    headers: { Authorization: auth, Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify(corpo),
  });
  const t = await r.text();
  if (!r.ok) sair(`O WordPress recusou a gravação (${r.status}): ${t.replace(/<[^>]+>/g, ' ').slice(0, 300)}`);
}

const rotaDe = (p) => (p.type === 'post' ? 'posts' : p.type === 'elementor_library' ? 'elementor_library' : 'pages');
// Uma página ou um artigo; se o número não for de nenhum, um modelo do Elementor (cabeçalho, rodapé...).
// Nos modelos só se troca o conteúdo: as condições (onde aparece) ficam como estão.
async function abrir(ref) {
  try {
    return await paginaEmEdicao(ref);
  } catch (e) {
    if (!/^\d+$/.test(String(ref).trim()) || !/^Não encontrei/.test(e.message)) throw e;
  }
  return modeloEmEdicao(ref);
}
const elementorDe = (p) => {
  try { return lerElementor(p); } catch { return []; }
};
const descrever = (p) => {
  const els = elementorDe(p);
  return els.length ? `Elementor, ${contar(els)} elementos` : `blocos, ${String(p.content?.raw || '').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length} palavras`;
};
const META = ['_elementor_data', '_elementor_page_settings', '_elementor_edit_mode', '_elementor_template_type'];
const corpoDe = (meta = {}, conteudo) => {
  const m = {};
  for (const k of META) {
    if (meta[k] === undefined || meta[k] === null || meta[k] === '') continue;
    m[k] = k === '_elementor_data' && typeof meta[k] !== 'string' ? JSON.stringify(meta[k]) : meta[k];
  }
  const corpo = { content: conteudo ?? '' };
  if (Object.keys(m).length) corpo.meta = m;
  return corpo;
};
async function limparCss(eraElementor) {
  if (!eraElementor) return '';
  try {
    await wp('elementor/v1/cache', { method: 'DELETE' });
    return '  CSS do Elementor   limpo (as páginas voltam a gerá-lo na próxima visita)';
  } catch {
    return '  CSS do Elementor   não consegui limpar: abrir a página no Elementor e ver se o desenho está certo';
  }
}

console.log(`\n  SÓ NESTE COMPUTADOR · ${cliente} · ${identidade(site)} (${onde === 'live' ? 'SITE REAL' : onde})`);

// Dentro de uma função para sair com return: no Windows, process.exit com ligações abertas faz o Node rebentar.
await (async () => {
if (repor) {
  let copia;
  try { copia = JSON.parse(readFileSync(pos[0], 'utf8')); } catch { sair(`Não consegui ler a cópia ${pos[0]}.`); }
  if (!copia?.id) sair('Esta cópia não tem o número da página.');
  const actual = await abrir(copia.id);
  if (actual.status === 'trash') sair(`A página ${actual.id} está no lixo. Repor faz-se à mão, no WordPress.`);
  console.log(`
  repor              ${actual.id} · ${actual.title?.raw} · ${actual.status}
  endereço           ${actual.link}
  agora              ${descrever(actual)}
  fica como estava   ${descrever({ meta: copia.meta, content: { raw: copia.conteudo } })}  (cópia ${pos[0]})
`);
  if (!confirmo) {
    console.log('  Nada foi gravado. Para repor, depois do sim da pessoa: acrescentar --confirmo\n');
    return;
  }
  const antes = guardarCopia(actual);
  await gravar(rotaDe(actual), actual.id, corpoDe(copia.meta, copia.conteudo));
  const css = await limparCss(elementorDe({ meta: copia.meta }).length > 0);
  console.log(`  Reposto. O estado de antes de repor ficou em ${antes.replace(/^.*[\\/]clientes[\\/]/, 'clientes/')}\n${css}\n  ver               ${actual.link}\n`);
  return;
}

const rascunho = await abrir(pos[0]);
const publicada = await abrir(pos[1]);
if (rascunho.id === publicada.id) sair('O rascunho e a página publicada são a mesma.');
if (rascunho.status !== 'draft') sair(`A página ${rascunho.id} está em "${rascunho.status}", não em rascunho. O que se passa para cima tem de ser um rascunho.`);
if (publicada.status !== 'publish') sair(`A página ${publicada.id} está em "${publicada.status}". Este script só substitui páginas publicadas; um rascunho grava-se com os scripts do kit.`);
if (rascunho.type !== publicada.type) sair(`Um é ${rascunho.type} e o outro ${publicada.type}. Têm de ser do mesmo tipo (página com página, artigo com artigo).`);
const elRascunho = elementorDe(rascunho);
const elPublicada = elementorDe(publicada);
if (!elRascunho.length && !String(rascunho.content?.raw || '').trim()) sair(`O rascunho ${rascunho.id} está vazio.`);

const avisos = [];
if (new Date(publicada.modified_gmt) > new Date(rascunho.date_gmt)) {
  avisos.push(`A página publicada foi alterada em ${publicada.modified.replace('T', ' ')}, depois de o rascunho ser criado: essas alterações perdem-se.`);
}
if (elPublicada.length && !elRascunho.length) avisos.push('A publicada é Elementor e o rascunho não: a página deixa de ser editada no Elementor.');
if (rascunho.template !== publicada.template) avisos.push(`Modelo de página diferente (${rascunho.template || 'predefinido'} no rascunho, ${publicada.template || 'predefinido'} na publicada): fica o da publicada.`);

console.log(`
  rascunho           ${rascunho.id} · ${rascunho.title?.raw} · ${descrever(rascunho)}
  passa para cima de ${publicada.id} · ${publicada.title?.raw} · ${descrever(publicada)}
  endereço           ${publicada.link}
  fica igual         título, endereço, estado publicado, imagem de destaque, SEO
  muda               o conteúdo inteiro da página
${avisos.map((a) => `  ATENÇÃO            ${a}`).join('\n')}`);

if (!confirmo) {
  console.log(`
  Nada foi gravado. Ver antes o rascunho: ${site}/?page_id=${rascunho.id}&preview=true
  Para gravar, depois do sim da pessoa: node scripts/substituir.mjs ${rascunho.id} ${publicada.id} --confirmo
`);
  return;
}

const copia = guardarCopia(publicada);
await gravar(rotaDe(publicada), publicada.id, corpoDe(rascunho.meta, rascunho.content?.raw));
const depois = await abrir(publicada.id);
const certo = depois.status === 'publish' && JSON.stringify(elementorDe(depois)) === JSON.stringify(elRascunho);
const css = await limparCss(elRascunho.length > 0);
const relCopia = copia.replace(/^.*[\\/]clientes[\\/]/, 'clientes/');
console.log(`
  ${certo ? 'Feito' : 'Gravado, mas a confirmação não bateu certo: ver a página já'}. ${publicada.link}
  estado             ${depois.status}
  cópia de antes     ${relCopia}
${css}
  voltar atrás       node scripts/substituir.mjs --repor "${relCopia}"
  O rascunho ${rascunho.id} fica como estava (apaga-se à mão, se já não for preciso).
`);
})().catch((e) => { if (e !== PARAR) throw e; });
