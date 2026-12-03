// Numa página publicada só grava no nível gestor (a tranca do wp.mjs); num rascunho, em qualquer nível.
//
// Ajusta o SEO de uma página ou artigo do cliente activo, publicado ou em rascunho:
//  · o título e a descrição para o Google e a frase-chave do Yoast;
//  · o nível dos títulos do Elementor (h1, h2, h3... de um título escolhido pelo texto).
// Sem --confirmo só mostra o que está e o que vai mudar. Com --confirmo guarda antes uma cópia em
// clientes/<cliente>/copias/ e grava pela tranca do kit (scripts/wp.mjs), que nunca publica, despublica nem apaga.
//
// O Yoast não abre estes campos à API do WordPress. Para os gravar, o site precisa de um snippet (uma vez,
// feito por uma pessoa, em Snippets): ver SNIPPET_YOAST abaixo, ou correr com --snippet para o mostrar.
//
// uso: node scripts/seo-pagina.mjs <id|endereço>                                   mostra o SEO e os títulos
//      node scripts/seo-pagina.mjs <id> --titulo "..." --descricao "..." --chave "..."
//      node scripts/seo-pagina.mjs <id> --h "texto do título=h2" [--h "outro=h3"]
//      ... --confirmo                                                             grava (só depois do sim da pessoa)
//      node scripts/seo-pagina.mjs --snippet                                        mostra o snippet do Yoast
// Depois do primeiro pedido ao site, sai-se sem process.exit (no Windows, com ligações abertas, o Node rebenta).
import { wp, exigirLigacao, site, cliente, ambiente, paginaEmEdicao, guardarCopia, lerElementor } from './wp.mjs';
import { identidade } from './ambiente.mjs';

const SNIPPET_YOAST = `add_action('init', function () {
  // Abre o título, a descrição e a frase-chave do Yoast à API do WordPress, só para quem pode editar a página.
  foreach (['page', 'post'] as $tipo) {
    foreach (['_yoast_wpseo_title', '_yoast_wpseo_metadesc', '_yoast_wpseo_focuskw'] as $chave) {
      register_post_meta($tipo, $chave, [
        'type' => 'string', 'single' => true, 'show_in_rest' => true,
        'auth_callback' => function ($permitido, $meta, $post_id) { return current_user_can('edit_post', $post_id); },
      ]);
    }
  }
});`;

const args = process.argv.slice(2);
if (args.includes('--snippet')) {
  console.log(`\n  Snippet para o site (Snippets > Adicionar novo > PHP, "Executar em todo o lado", activar):\n\n${SNIPPET_YOAST}\n`);
  process.exit(0);
}
exigirLigacao();

const valor = (nome) => { const i = args.indexOf(nome); return i >= 0 ? args[i + 1] : undefined; };
const todos = (nome) => args.flatMap((a, i) => (a === nome ? [args[i + 1]] : []));
const confirmo = args.includes('--confirmo');
const opcoes = new Set(['--titulo', '--descricao', '--chave', '--h']);
const pos = args.filter((a, i) => !a.startsWith('--') && !opcoes.has(args[i - 1]));

const PARAR = new Error('parar');
let rede = false;
const sair = (m) => { console.error(`\n  ${m}\n`); if (!rede) process.exit(1); process.exitCode = 1; throw PARAR; };
if (pos.length !== 1) sair('uso: node scripts/seo-pagina.mjs <id|endereço> [--titulo "..."] [--descricao "..."] [--chave "..."] [--h "texto=h2"] [--confirmo]');

const onde = ambiente();
if (!['live', 'staging', 'local', 'treino'].includes(onde)) {
  sair(`Parei: ${identidade(site)} não está confirmado (${onde}). Ligar o cliente com node scripts/ligacao.mjs e confirmar o site.`);
}

const YOAST = { titulo: '_yoast_wpseo_title', descricao: '_yoast_wpseo_metadesc', chave: '_yoast_wpseo_focuskw' };
const novos = Object.fromEntries(Object.keys(YOAST).map((k) => [k, valor(`--${k}`)]).filter(([, v]) => v !== undefined));
const mudancasH = todos('--h').map((x) => {
  const m = String(x || '').match(/^(.+)=(h[1-6]|p|div|span)$/i);
  if (!m) sair(`--h "${x}": escrever "texto do título=h2".`);
  return { texto: m[1].trim(), nivel: m[2].toLowerCase() };
});

const limpo = (t) => String(t || '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
// Títulos do Elementor: widget de título (header_size) e caixas com título (title_size).
const titulosDe = (els) => {
  const r = [];
  const andar = (e) => {
    const s = e.settings || {};
    if (e.widgetType === 'heading') r.push({ e, campo: 'header_size', nivel: s.header_size || 'h2', texto: limpo(s.title) });
    if (['icon-box', 'image-box'].includes(e.widgetType) && s.title_text) r.push({ e, campo: 'title_size', nivel: s.title_size || 'h3', texto: limpo(s.title_text) });
    (e.elements || []).forEach(andar);
  };
  els.forEach(andar);
  return r;
};

console.log(`\n  SÓ NESTE COMPUTADOR · ${cliente} · ${identidade(site)} (${onde === 'live' ? 'SITE REAL' : onde})`);

await (async () => {
rede = true;
const p = await paginaEmEdicao(pos[0]);
if (!['publish', 'draft'].includes(p.status)) sair(`A página ${p.id} está em "${p.status}". Só se ajustam páginas publicadas e rascunhos.`);
const rota = p.type === 'post' ? 'posts' : 'pages';
const meta = p.meta || {};
const yoastAberto = Object.values(YOAST).every((k) => k in meta);
const els = (() => { try { return lerElementor(p); } catch { return []; } })();
const titulos = titulosDe(els);
const yh = p.yoast_head_json || {};

console.log(`
  página             ${p.id} · ${p.title?.raw} · ${p.status === 'publish' ? 'PUBLICADA' : 'rascunho'}
  endereço           ${p.link}
  título Google      ${yh.title || '(sem Yoast)'}  (${(yh.title || '').length} caracteres)
  descrição          ${yh.description || '(vazia)'}  (${(yh.description || '').length} caracteres)
  frase-chave        ${yoastAberto ? meta._yoast_wpseo_focuskw || '(vazia)' : '(só com o snippet)'}
  títulos            ${titulos.length ? '' : '(página sem Elementor ou sem títulos)'}
${titulos.filter((t) => /^h[1-6]$/.test(t.nivel)).map((t) => `    ${t.nivel}  ${t.texto.slice(0, 90)}`).join('\n')}`);

const h1s = titulos.filter((t) => t.nivel === 'h1').length;
if (h1s !== 1) console.log(`\n  ATENÇÃO            ${h1s} h1 na página (deve haver um só; o do tema conta à parte se o título da página estiver visível).`);

if (!Object.keys(novos).length && !mudancasH.length) { console.log(''); return; }

// ---------- o que muda ----------
const corpo = {};
const linhas = [];
if (Object.keys(novos).length) {
  if (!yoastAberto) {
    sair(`O Yoast deste site não abre o título e a descrição à API. Uma pessoa põe o snippet uma vez
  (node scripts/seo-pagina.mjs --snippet) e volta-se a correr. Até lá, colar à mão no Yoast.`);
  }
  corpo.meta = {};
  for (const [k, v] of Object.entries(novos)) {
    corpo.meta[YOAST[k]] = v;
    const lim = { titulo: [50, 60], descricao: [140, 155] }[k];
    const aviso = lim && (v.length < lim[0] || v.length > lim[1]) ? `  ATENÇÃO: o ideal é ${lim[0]} a ${lim[1]}` : '';
    linhas.push(`  ${k.padEnd(18)} "${meta[YOAST[k]] || ''}" → "${v}" (${v.length} caracteres)${aviso}`);
  }
}
if (mudancasH.length) {
  if (!els.length) sair('A página não é Elementor: os títulos mudam-se no editor do WordPress.');
  for (const m of mudancasH) {
    const achados = titulos.filter((t) => t.texto.toLowerCase().includes(m.texto.toLowerCase()));
    if (achados.length !== 1) {
      sair(`"${m.texto}" corresponde a ${achados.length} títulos. Escrever mais do texto para escolher um só.${achados.length ? `\n${achados.map((t) => `    ${t.nivel}  ${t.texto.slice(0, 90)}`).join('\n')}` : ''}`);
    }
    const t = achados[0];
    linhas.push(`  título             ${t.nivel} → ${m.nivel}  "${t.texto.slice(0, 70)}"`);
    t.e.settings[t.campo] = m.nivel;
  }
  const depoisH = titulosDe(els).filter((t) => t.nivel === 'h1').length;
  if (depoisH !== 1) linhas.push(`  ATENÇÃO            depois da mudança ficam ${depoisH} h1 na página`);
  corpo.meta = { ...(corpo.meta || {}), _elementor_data: JSON.stringify(els) };
}
console.log(`\n  muda\n${linhas.join('\n')}`);

if (!confirmo) {
  console.log(`\n  Nada foi gravado.${p.status === 'publish' ? ' É uma página PUBLICADA: gravar só depois do sim da pessoa nesta conversa.' : ''}
  Para gravar: acrescentar --confirmo\n`);
  return;
}

const copia = guardarCopia(p);
await wp(`wp/v2/${rota}/${p.id}`, { method: 'POST', body: { ...(p.status === 'draft' ? { status: 'draft' } : {}), ...corpo } });
const d = await paginaEmEdicao(p.id);
const certoYoast = Object.entries(novos).every(([k, v]) => (d.meta || {})[YOAST[k]] === v);
const certoH = !mudancasH.length || JSON.stringify(lerElementor(d)) === JSON.stringify(els);
const relCopia = copia.replace(/^.*[\\/]clientes[\\/]/, 'clientes/');
const voltar = [
  ...Object.keys(novos).map((k) => `--${k} "${meta[YOAST[k]] || ''}"`),
].join(' ');
console.log(`
  ${certoYoast && certoH ? 'Feito' : 'Gravado, mas a confirmação não bateu certo: ver a página já'}. ${d.link}
  estado             ${d.status}
  título Google      ${d.yoast_head_json?.title || ''}
  descrição          ${d.yoast_head_json?.description || ''}
  cópia de antes     ${relCopia}${voltar ? `\n  voltar atrás (SEO) node scripts/seo-pagina.mjs ${p.id} ${voltar} --confirmo` : ''}${mudancasH.length ? `\n  voltar atrás (títulos) node scripts/substituir.mjs --repor "${relCopia}"` : ''}
  Limpar a cache do LiteSpeed para o Google e os visitantes verem já a mudança.
`);
})().catch((e) => { if (e !== PARAR) throw e; });
