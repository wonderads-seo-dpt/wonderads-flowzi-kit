// Começa um trabalho no repositório GitHub do cliente activo: um ramo kit/<data>-<nome> feito a partir do ramo
// principal actualizado. As páginas e os artigos escrevem-se depois em clientes/<cliente>/repo/, e entregam-se
// com node scripts/github-enviar.mjs. Sem nome, lista os trabalhos do kit e o estado dos Pull Requests.
// uso: node scripts/github-ramo.mjs <nome-curto>      começa (ou retoma, se já existir) o ramo kit/...-<nome>
//      node scripts/github-ramo.mjs                   lista os ramos do kit e os Pull Requests
import { exigirRepo, prepararCopia, git, prsDoKit, alteracoesPorGravar, ramoActual, PREFIXO, cliente, repo } from './github.mjs';

exigirRepo();
const nome = process.argv[2];
const { principal } = await prepararCopia();

if (!nome) {
  const prs = await prsDoKit();
  const locais = git(['branch', '--list', `${PREFIXO}*`, '--format=%(refname:short)']).split('\n').filter(Boolean);
  const estado = (p) => (p.merged_at ? 'publicado (merge feito)' : p.state === 'closed' ? 'fechado sem merge' : p.draft ? 'aberto, em rascunho' : 'aberto, à espera de revisão');
  console.log(`\n  ${repo} · ramo actual: ${ramoActual()}\n`);
  if (!prs.length && !locais.length) console.log('  Ainda não há trabalhos do kit neste repositório.\n');
  for (const p of prs) console.log(`  #${p.number}  ${p.head.ref.padEnd(40)} ${estado(p)}\n        ${p.html_url}`);
  const semPr = locais.filter((r) => !prs.some((p) => p.head.ref === r));
  for (const r of semPr) console.log(`  —    ${r.padEnd(40)} só neste computador (ainda não entregue)`);
  console.log('');
  process.exit(0);
}

if (!/^[a-z0-9][a-z0-9-]{1,40}$/.test(nome)) throw new Error('O nome do trabalho vai em minúsculas, sem espaços nem acentos: pagina-implantes, artigo-sono.');
const pendentes = alteracoesPorGravar();
if (pendentes) {
  throw new Error(`Há alterações por entregar no ramo ${ramoActual()}:\n${pendentes.split('\n').map((l) => `    ${l}`).join('\n')}\n  Entregar primeiro (node scripts/github-enviar.mjs "...") ou perguntar à pessoa o que fazer com elas.`);
}

// Retomar um trabalho já começado (neste computador ou já entregue), em vez de fazer outro.
const existentes = [
  ...git(['branch', '--list', `${PREFIXO}*-${nome}`, '--format=%(refname:short)']).split('\n'),
  ...git(['branch', '-r', '--list', `origin/${PREFIXO}*-${nome}`, '--format=%(refname:short)']).split('\n').map((r) => r.replace(/^origin\//, '')),
].filter(Boolean);
if (existentes.length) {
  const ramo = existentes.sort().pop();
  const prs = (await prsDoKit()).filter((p) => p.head.ref === ramo);
  if (prs.some((p) => p.merged_at)) {
    throw new Error(`O trabalho ${ramo} já foi publicado (merge feito). Para mudar o que lá está, começar outro com um nome novo (por exemplo ${nome}-2).`);
  }
  git(['checkout', '--quiet', ramo]);
  git(['merge', '--ff-only', '--quiet', `origin/${ramo}`], { permitirFalha: true });
  console.log(`\n  A retomar o trabalho ${ramo} (repositório ${repo}).\n  Escrever em clientes/${cliente}/repo/ e entregar com node scripts/github-enviar.mjs "o que mudou".\n`);
  process.exit(0);
}

const hoje = new Date().toISOString().slice(0, 10);
const ramo = `${PREFIXO}${hoje}-${nome}`;
git(['checkout', '--quiet', '-b', ramo, `origin/${principal}`]);
git(['branch', '--quiet', '--unset-upstream'], { permitirFalha: true });
console.log(`
  ramo            ${ramo} (a partir de ${principal}, actualizado agora)
  repositório     ${repo}
  escrever em     clientes/${cliente}/repo/
  entregar        node scripts/github-enviar.mjs "o que mudou"   (abre um Pull Request; o ${principal} não muda)
`);
