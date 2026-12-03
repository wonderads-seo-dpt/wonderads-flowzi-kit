// Publica ou despublica (volta a rascunho) uma página ou um artigo do WordPress do cliente activo. Só no nível gestor.
// Guarda antes uma cópia em clientes/<cliente>/copias/. Apagar continua bloqueado para todos: faz-se à mão, no WordPress.
// uso: node scripts/publicar.mjs publicar <número | endereço | slug>
//      node scripts/publicar.mjs despublicar <número | endereço | slug>
//      node scripts/publicar.mjs <publicar|despublicar> modelo <número>     (cabeçalho, rodapé, secção do Elementor)
import { exigirLigacao, paginaEmEdicao, modeloEmEdicao, guardarCopia, mudarEstado, ligacoes, site, cliente } from './wp.mjs';
import { exigirGestor } from './nivel.mjs';

const [accao, alvo, num] = process.argv.slice(2);
if (!['publicar', 'despublicar'].includes(accao) || !alvo) {
  console.error('\n  uso: node scripts/publicar.mjs <publicar|despublicar> <número | endereço | slug>\n       node scripts/publicar.mjs <publicar|despublicar> modelo <número>\n');
  process.exit(1);
}
exigirGestor(`${accao} no WordPress`);
exigirLigacao();

const modelo = alvo === 'modelo';
const pagina = modelo ? await modeloEmEdicao(num) : await paginaEmEdicao(alvo);
const tipo = modelo ? 'elementor_library' : pagina.type === 'post' ? 'posts' : 'pages';
const estado = accao === 'publicar' ? 'publish' : 'draft';
if (pagina.status === estado) {
  console.log(`\n  "${pagina.title?.raw}" já está ${estado === 'publish' ? 'publicado' : 'em rascunho'}. Nada a fazer.\n`);
} else {
  const copia = guardarCopia(pagina);
  const res = await mudarEstado(tipo, pagina.id, estado);
  const l = ligacoes(pagina.id, tipo === 'posts');
  console.log(`
  ${modelo ? 'modelo' : tipo === 'posts' ? 'artigo' : 'página'}          ${pagina.id} · ${pagina.title?.raw}
  estado          ${pagina.status} → ${res.status}${res.status === 'publish' ? ` (visível em ${res.link || site})` : ' (já não se vê no site)'}
  cliente         ${cliente} · ${site}
  cópia antes     ${copia.replace(/^.*clientes/, 'clientes')}
  editar          ${l.editar}
`);
}
