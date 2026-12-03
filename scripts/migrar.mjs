// Traz o trabalho de uma pasta antiga do kit (qualquer versão) para esta pasta nova. Corre-se NA PASTA NOVA.
// Copia só o que é vosso: os clientes (com as ligações, cópias e páginas), o cliente activo, a chave da Pixabay,
// as skills próprias de clientes, as notas de plataformas e as regras locais. O kit novo fica como veio.
// A pasta antiga não muda: fica como cópia de segurança até se confirmar que está tudo bem.
// uso: node scripts/migrar.mjs "<pasta antiga>"                 copia o que ainda não existe aqui
//      node scripts/migrar.mjs "<pasta antiga>" --substituir    substitui também o que já existe aqui (ex.: correr outra vez)
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { raiz, copiar } from './clientes.mjs';

const args = process.argv.slice(2);
const substituir = args.includes('--substituir');
let antiga = args.find((a) => !a.startsWith('--'));
if (!antiga) {
  console.error('\n  uso: node scripts/migrar.mjs "<pasta antiga do kit>"\n  (no Windows: arrastar a pasta antiga para o terminal escreve o caminho)\n');
  process.exit(1);
}
antiga = resolve(antiga.replace(/^["']|["']$/g, ''));
// O "Extrair tudo" do Windows deixa às vezes uma pasta dentro de outra com o mesmo nome.
if (!existsSync(join(antiga, 'clientes'))) {
  const dentro = existsSync(antiga) ? readdirSync(antiga).map((n) => join(antiga, n)).find((p) => existsSync(join(p, 'clientes'))) : '';
  if (dentro) antiga = dentro;
}
if (!existsSync(join(antiga, 'clientes'))) {
  console.error(`\n  Não encontrei a pasta clientes/ em ${antiga}. Confirmar que é a pasta antiga do kit (a que tem CLAUDE.md, scripts/ e clientes/).\n`);
  process.exit(1);
}
if (resolve(antiga) === resolve(raiz)) {
  console.error('\n  Essa é esta mesma pasta. Correr isto na pasta NOVA, com o caminho da ANTIGA.\n');
  process.exit(1);
}

const feito = [];
const saltado = [];
const levar = (rel, nome = rel) => {
  const de = join(antiga, rel);
  const para = join(raiz, rel);
  if (!existsSync(de)) return;
  if (existsSync(para) && !substituir) { saltado.push(nome); return; }
  copiar(de, para);
  feito.push(nome);
};

// 1. Os clientes, um a um (com .env, copias/, paginas/, repo/...).
for (const c of readdirSync(join(antiga, 'clientes'))) {
  if (statSync(join(antiga, 'clientes', c)).isDirectory()) levar(join('clientes', c), `cliente ${c}`);
}
// 2. Ficheiros soltos que são vossos.
levar('.cliente', 'cliente activo (.cliente)');
levar('.env.pixabay', 'chave da Pixabay');
levar('CLAUDE.local.md', 'regras locais (CLAUDE.local.md)');
levar('local', 'pasta local/');
levar(join('.claude', 'settings.local.json'), 'autorizações locais do Claude');
// 3. Skills próprias (as que o kit novo não traz, como <cliente>-<tarefa>).
const skillsAntigas = join(antiga, '.claude', 'skills');
if (existsSync(skillsAntigas)) {
  for (const s of readdirSync(skillsAntigas)) {
    if (existsSync(join(raiz, '.claude', 'skills', s))) continue; // do kit: fica a versão nova
    levar(join('.claude', 'skills', s), `skill ${s}`);
  }
}
// 4. O que se aprendeu sobre plataformas.
if (existsSync(join(antiga, 'plataformas'))) {
  for (const p of readdirSync(join(antiga, 'plataformas'))) if (p !== 'README.md') levar(join('plataformas', p), `plataforma ${p}`);
}

console.log(`\n  De:   ${antiga}\n  Para: ${raiz}\n`);
console.log(feito.length ? `  Copiado:\n${feito.map((f) => `    - ${f}`).join('\n')}` : '  Nada copiado.');
if (saltado.length) console.log(`\n  Já existia aqui, ficou como estava (para substituir: --substituir):\n${saltado.map((f) => `    - ${f}`).join('\n')}`);
console.log(`
  A pasta antiga não mudou. Quando tudo estiver bem na nova (abrir o Claude aqui, /cliente, ver os clientes),
  pode apagar-se à mão. O nível gestor (se houver) vive fora das pastas e continua a valer.
`);
