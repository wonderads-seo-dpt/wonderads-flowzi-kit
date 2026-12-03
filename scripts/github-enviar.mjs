// Entrega o trabalho do ramo kit/... actual: grava as alterações da cópia local (commit), envia o ramo para o GitHub
// e abre um Pull Request em rascunho para o ramo principal (ou actualiza o que já está aberto).
// O ramo principal não muda: o site só muda quando uma pessoa fizer o merge no GitHub.
// Recusa segredos, automatismos (.github/), configuração de domínio e ficheiros grandes; assinala no Pull Request
// as alterações técnicas (package.json, configuração), para quem revê.
// uso: node scripts/github-enviar.mjs "o que mudou"
import { statSync } from 'node:fs';
import { join } from 'node:path';
import {
  exigirRepo, prepararCopia, git, temCopia, ramoActual, prsDoRamo, abrirPr,
  PREFIXO, PROIBIDOS, TECNICOS, SEGREDOS, cliente, repo, copiaLocal,
} from './github.mjs';

exigirRepo();
const mensagem = (process.argv[2] || '').trim();
if (!mensagem) {
  console.error('\n  uso: node scripts/github-enviar.mjs "o que mudou"   (uma frase, em português: "Página de implantes nova")\n');
  process.exit(1);
}
if (!temCopia()) throw new Error('Ainda não há cópia do repositório. Começar com node scripts/github-ramo.mjs <nome>.');
const { info, principal } = await prepararCopia();
const ramo = ramoActual();
if (!ramo.startsWith(PREFIXO) || ramo === principal) {
  throw new Error(`O ramo actual é ${ramo}. O kit só entrega a partir de um ramo ${PREFIXO}...: começar com node scripts/github-ramo.mjs <nome> (as alterações por gravar vão junto).`);
}
const anteriores = await prsDoRamo(ramo);
if (anteriores.some((p) => p.merged_at)) throw new Error(`O ramo ${ramo} já foi publicado (merge feito). Começar outro trabalho: node scripts/github-ramo.mjs <nome-novo>.`);

git(['add', '-A']);
const alterados = git(['diff', '--cached', '--name-status']).split('\n').filter(Boolean).map((l) => {
  const [estado, ...resto] = l.split('\t');
  return { estado: estado[0], ficheiro: resto.pop() };
});

// O que não se entrega.
const recusas = [];
for (const { estado, ficheiro } of alterados) {
  const p = PROIBIDOS.find(([re]) => re.test(ficheiro));
  if (p) recusas.push(`${ficheiro}: ${p[1]}`);
  if (estado !== 'D') {
    let tamanho = 0;
    try { tamanho = statSync(join(copiaLocal, ficheiro)).size; } catch {}
    if (tamanho > 5 * 1024 * 1024) recusas.push(`${ficheiro}: ${(tamanho / 1048576).toFixed(1).replace('.', ',')} MB (máximo 5 MB; comprimir a imagem ou o vídeo)`);
  }
}
const adicionadas = git(['diff', '--cached', '-U0', '--no-color', '--text']).split('\n').filter((l) => l.startsWith('+') && !l.startsWith('+++'));
const segredo = adicionadas.find((l) => SEGREDOS.test(l));
if (segredo) recusas.push(`uma linha nova parece ter uma chave ou password (${segredo.match(SEGREDOS)[0].slice(0, 12)}...)`);
if (recusas.length) {
  git(['reset', '--quiet']);
  throw new Error(`Não entreguei nada:\n${recusas.map((r) => `    - ${r}`).join('\n')}\n  Tirar isto das alterações e voltar a correr. Se for mesmo preciso, quem gere o repositório faz essa parte à mão.`);
}

const tecnicos = alterados.filter(({ ficheiro }) => TECNICOS.test(ficheiro));
const apagados = alterados.filter(({ estado }) => estado === 'D');
const pesadas = alterados.filter(({ estado, ficheiro }) => {
  if (estado === 'D' || !/\.(jpe?g|png|gif|webp|avif|svg)$/i.test(ficheiro)) return false;
  try { return statSync(join(copiaLocal, ficheiro)).size > 400 * 1024; } catch { return false; }
});

if (alterados.length) {
  const identidade = git(['config', 'user.email'], { permitirFalha: true });
  const autor = identidade.ok && identidade.saida ? [] : ['-c', 'user.name=Kit da agência', '-c', 'user.email=kit@localhost'];
  git([...autor, 'commit', '--quiet', '-m', mensagem]);
}
const porEnviar = git(['rev-list', '--count', `origin/${principal}..HEAD`]);
if (porEnviar === '0') {
  console.log('\n  Não há nada para entregar: o ramo é igual ao principal. Escrever primeiro em clientes/' + cliente + '/repo/.\n');
  process.exit(0);
}
git(['push', '--quiet', 'origin', `HEAD:refs/heads/${ramo}`]);

const todos = git(['diff', '--name-status', `origin/${principal}...HEAD`]).split('\n').filter(Boolean);
const corpo = [
  `Trabalho feito com o kit da agência (cliente ${cliente}).`,
  '',
  `**${mensagem}**`,
  '',
  '### Ficheiros',
  ...todos.map((l) => { const [e, ...f] = l.split('\t'); return `- \`${f.pop()}\` (${{ A: 'novo', M: 'alterado', D: 'apagado', R: 'mudou de nome' }[e[0]] || e})`; }),
  ...(tecnicos.length ? ['', '### Atenção: alterações técnicas', ...tecnicos.map(({ ficheiro }) => `- \`${ficheiro}\``), 'Rever com quem gere o código antes do merge.'] : []),
  '',
  '### Antes do merge',
  '- [ ] Ver a pré-visualização em computador e em telemóvel',
  '- [ ] Texto aprovado pelo cliente',
  '- [ ] Contactos iguais aos do Perfil de Empresa Google',
  '',
  'O merge publica no site. O kit nunca o faz: é sempre uma pessoa.',
].join('\n');

let pr = anteriores.find((p) => p.state === 'open');
const novo = !pr;
if (novo) pr = await abrirPr({ titulo: mensagem, ramo, base: principal, corpo });

console.log(`
  ramo            ${ramo} (${porEnviar} gravaç${porEnviar === '1' ? 'ão' : 'ões'} à frente de ${principal})
  pull request    #${pr.number} ${novo ? 'aberto agora' : 'actualizado'}${pr.draft ? ', em rascunho' : ''}
  ver e aprovar   ${pr.html_url}
  repositório     ${repo}${info.private ? '' : ' (PÚBLICO: o Pull Request vê-se na internet)'}
${tecnicos.length ? `\n  Atenção: há alterações técnicas (${tecnicos.map((t) => t.ficheiro).join(', ')}). Ficaram assinaladas no Pull Request.` : ''}${apagados.length ? `\n  Atenção: ${apagados.length} ficheiro(s) apagado(s) neste trabalho: ${apagados.map((a) => a.ficheiro).join(', ')}.` : ''}${pesadas.length ? `\n  Aviso: imagens com mais de 400 KB (${pesadas.map((p) => p.ficheiro).join(', ')}). Convém comprimir (WebP, até 1 600 px de largura).` : ''}
  O site só muda quando uma pessoa fizer o merge no GitHub. Se o alojamento faz pré-visualizações
  (Vercel, Netlify, Cloudflare), o endereço aparece no Pull Request daqui a uns minutos.
`);
