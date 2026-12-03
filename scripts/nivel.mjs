// Níveis de acesso do kit: "equipa" (o normal) e "gestor".
// O nível gestor vem de uma credencial assinada com a chave da WonderAds (a mesma das versões do kit) e presa a um
// computador: copiada para outro, deixa de valer. Vive fora do kit (~/.wonderads-kit/nivel.json), por isso o
// /actualizar não lhe toca. Sem credencial válida, o nível é "equipa".
//
// uso: node scripts/nivel.mjs                                  diz o nível deste computador
//      node scripts/nivel.mjs --identificador                  o código deste computador, para pedir o nível gestor
//      node scripts/nivel.mjs --emitir "Nome" <código> [dias]  (só quem tem a chave privada) faz a credencial
//      node scripts/nivel.mjs --instalar <ficheiro.json>       instala a credencial recebida neste computador
//      node scripts/nivel.mjs --sair                           volta ao nível equipa neste computador
import { createHash, createPrivateKey, createPublicKey, sign, verify } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, hostname, userInfo, platform } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CHAVE_WONDERADS } from './assinatura.mjs';

export const PASTA = join(homedir(), '.wonderads-kit');
export const FICHEIRO = join(PASTA, 'nivel.json');
const PRIVADA = join(PASTA, 'chave-assinatura-privada.pem');

// O código do computador: nome do computador, utilizador e sistema. Não é segredo; só prende a credencial à máquina.
export function identificador() {
  let utilizador = '';
  try { utilizador = userInfo().username; } catch {}
  return createHash('sha256').update(`${hostname().toLowerCase()}|${utilizador.toLowerCase()}|${platform()}`).digest('hex').slice(0, 16);
}

const texto = (dados) => Buffer.from(JSON.stringify(dados), 'utf8');

function validar(credencial) {
  const { dados, assinatura } = credencial || {};
  if (!dados || !assinatura) return 'a credencial está incompleta';
  let ok = false;
  try { ok = verify(null, texto(dados), createPublicKey(CHAVE_WONDERADS), Buffer.from(assinatura, 'base64')); } catch {}
  if (!ok) return 'a assinatura não é da WonderAds';
  if (dados.computador !== identificador()) return 'a credencial é de outro computador';
  if (dados.validade && new Date(dados.validade) < new Date()) return `a credencial expirou em ${dados.validade}`;
  if (dados.nivel !== 'gestor') return 'nível desconhecido';
  return '';
}

let cache;
// { nivel: 'gestor' | 'equipa', nome, problema } — nunca lança: na dúvida, equipa.
export function nivel() {
  if (cache) return cache;
  cache = { nivel: 'equipa', nome: '', problema: '' };
  if (!existsSync(FICHEIRO)) return cache;
  try {
    const c = JSON.parse(readFileSync(FICHEIRO, 'utf8'));
    const problema = validar(c);
    cache = problema ? { nivel: 'equipa', nome: '', problema } : { nivel: 'gestor', nome: c.dados.nome, validade: c.dados.validade, problema: '' };
  } catch {
    cache = { nivel: 'equipa', nome: '', problema: 'a credencial não se lê' };
  }
  return cache;
}
export const eGestor = () => nivel().nivel === 'gestor';

// Para os scripts: pára com uma mensagem clara se o nível não chegar.
export function exigirGestor(oQue) {
  if (eGestor()) return;
  console.error(`\n  Bloqueado no nível equipa: ${oQue}.\n  Isto faz-se no nível gestor (ver o nível deste computador: node scripts/nivel.mjs). Pedir a um gestor.\n`);
  process.exit(1);
}

// ---------- linha de comandos ----------
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [accao, a, b, c] = process.argv.slice(2);
  if (accao === '--identificador') {
    console.log(`\n  Código deste computador: ${identificador()}\n  Enviar este código a um gestor para receber a credencial de gestor.\n`);
  } else if (accao === '--emitir') {
    if (!existsSync(PRIVADA)) { console.error(`\n  Só quem tem a chave privada da WonderAds (${PRIVADA}) emite credenciais.\n`); process.exit(1); }
    if (!a || !/^[0-9a-f]{16}$/.test(b || '')) { console.error('\n  uso: node scripts/nivel.mjs --emitir "Nome" <código de 16 letras> [dias, 365 por defeito]\n'); process.exit(1); }
    const dias = Number(c || 365);
    const dados = { nome: a, nivel: 'gestor', computador: b, emitido: new Date().toISOString().slice(0, 10), validade: new Date(Date.now() + dias * 864e5).toISOString().slice(0, 10) };
    const assinatura = sign(null, texto(dados), createPrivateKey(readFileSync(PRIVADA))).toString('base64');
    const { transferencias } = await import('./repositorio.mjs');
    const saida = join(transferencias(), `nivel-gestor-${a.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.json`);
    writeFileSync(saida, `${JSON.stringify({ dados, assinatura }, null, 2)}\n`);
    console.log(`\n  Credencial de gestor para ${a} (computador ${b}), válida até ${dados.validade}.\n  Ficheiro: ${saida}\n  Enviar à pessoa; ela instala com: node scripts/nivel.mjs --instalar <ficheiro>\n  Só funciona no computador com esse código.\n`);
  } else if (accao === '--instalar') {
    if (!a || !existsSync(a)) { console.error('\n  uso: node scripts/nivel.mjs --instalar <ficheiro.json>\n'); process.exit(1); }
    let credencial;
    try { credencial = JSON.parse(readFileSync(a, 'utf8')); } catch { console.error('\n  O ficheiro não é uma credencial do kit.\n'); process.exit(1); }
    const problema = validar(credencial);
    if (problema) { console.error(`\n  Não instalei: ${problema}.\n`); process.exit(1); }
    mkdirSync(PASTA, { recursive: true });
    writeFileSync(FICHEIRO, `${JSON.stringify(credencial, null, 2)}\n`);
    console.log(`\n  Nível gestor instalado neste computador (${credencial.dados.nome}, até ${credencial.dados.validade}).\n  Fechar e voltar a abrir o Claude Code para a guarda o ler.\n`);
  } else if (accao === '--sair') {
    rmSync(FICHEIRO, { force: true });
    console.log('\n  Este computador voltou ao nível equipa.\n');
  } else {
    const n = nivel();
    console.log(n.nivel === 'gestor'
      ? `\n  Nível: GESTOR (${n.nome}, até ${n.validade})\n  Altera páginas publicadas, publica e despublica no WordPress e na Shopify e muda o kit, sem perguntas. Apagar no WordPress, ninguém.\n`
      : `\n  Nível: equipa${n.problema ? ` (há uma credencial, mas ${n.problema})` : ''}\n  Rascunhos, páginas escondidas e Pull Requests. Páginas publicadas e o próprio kit não se alteram.\n  Código deste computador: ${identificador()}\n`);
  }
}
