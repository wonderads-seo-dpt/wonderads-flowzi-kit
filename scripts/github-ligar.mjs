// Reconhecimento do repositório GitHub do cliente activo: não muda nada no GitHub.
// Clona (ou actualiza) a cópia local em clientes/<cliente>/repo/, vê de que tipo é o site, onde estão as páginas
// e os artigos, como se publica e se o ramo principal está protegido. Grava o resumo em levantamento.md.
// uso: node scripts/github-ligar.mjs
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { exigirRepo, prepararCopia, lerRamo, git, repo, cliente, pasta, copiaLocal, enderecoRepo } from './github.mjs';

exigirRepo();
const { info, principal } = await prepararCopia();
git(['checkout', '--quiet', principal]);
git(['merge', '--ff-only', '--quiet', `origin/${principal}`], { permitirFalha: true });

const existe = (f) => existsSync(join(copiaLocal, f));
const lerJson = (f) => { try { return JSON.parse(readFileSync(join(copiaLocal, f), 'utf8')); } catch { return null; } };
const pkg = lerJson('package.json');
const dep = { ...(pkg?.dependencies || {}), ...(pkg?.devDependencies || {}) };

let tipo = 'HTML estático';
if (dep.astro) tipo = `Astro ${dep.astro}`;
else if (dep.next) tipo = `Next.js ${dep.next}`;
else if (dep.nuxt) tipo = `Nuxt ${dep.nuxt}`;
else if (dep['@sveltejs/kit']) tipo = 'SvelteKit';
else if (dep.gatsby) tipo = 'Gatsby';
else if (dep['@11ty/eleventy']) tipo = 'Eleventy';
else if (dep.vitepress) tipo = 'VitePress';
else if (dep['@docusaurus/core']) tipo = 'Docusaurus';
else if (dep.vite && (dep.react || dep.vue || dep.svelte)) tipo = `Vite (${dep.react ? 'React' : dep.vue ? 'Vue' : 'Svelte'})`;
else if (existe('hugo.toml') || existe('hugo.yaml') || (existe('config.toml') && existe('archetypes'))) tipo = 'Hugo';
else if (existe('_config.yml') || existe('Gemfile')) tipo = 'Jekyll';

// Pastas onde costumam viver as páginas e os artigos.
const CANDIDATAS = ['src/content', 'src/content/blog', 'src/content/posts', 'src/pages', 'src/app', 'app', 'pages', 'content', 'content/blog', 'content/posts', '_posts', 'posts', 'blog', 'src/routes', 'public'];
const contar = (d) => {
  let n = 0;
  const andar = (p, fundo) => {
    if (fundo > 4) return;
    for (const e of readdirSync(p, { withFileTypes: true })) {
      if (e.name.startsWith('.') || e.name === 'node_modules') continue;
      if (e.isDirectory()) andar(join(p, e.name), fundo + 1);
      else if (/\.(md|mdx|astro|html|njk|liquid|vue|svelte|tsx|jsx)$/.test(e.name)) n++;
    }
  };
  try { andar(join(copiaLocal, d), 0); } catch {}
  return n;
};
const pastas = CANDIDATAS.filter(existe).map((d) => `${d} (${contar(d)})`).filter((x) => !/\(0\)$/.test(x));
const htmlRaiz = readdirSync(copiaLocal).filter((f) => f.endsWith('.html'));

let publicacao = 'não sei: perguntar a quem gere o site';
if (existe('vercel.json') || existe('.vercel')) publicacao = 'Vercel';
else if (existe('netlify.toml') || existe('_redirects')) publicacao = 'Netlify';
else if (existe('wrangler.toml') || existe('wrangler.jsonc')) publicacao = 'Cloudflare';
else if (existe('CNAME')) publicacao = 'GitHub Pages';
let fluxos = [];
try { fluxos = readdirSync(join(copiaLocal, '.github/workflows')); } catch {}
if (fluxos.length && publicacao.startsWith('não sei')) publicacao = `GitHub Actions (${fluxos.join(', ')})`;
else if (fluxos.length) publicacao += ` · automatismos: ${fluxos.join(', ')}`;

let protegido = 'não sei';
try { protegido = (await lerRamo(principal)).protected ? 'sim' : 'NÃO'; } catch {}

// (info.permissions diz o papel da pessoa no repositório, não o que o token pode: a escrita só se confirma ao entregar.)
const alertas = [];
if (protegido === 'NÃO') alertas.push(`O ramo ${principal} não está protegido. O kit nunca grava lá, mas convém proteger: Settings → Branches (ou Rules) → exigir Pull Request antes do merge.`);
if (info.archived) alertas.push('O repositório está arquivado: não aceita alterações.');
if (!info.private) alertas.push('O repositório é público: os ramos e os Pull Requests do kit vêem-se na internet antes do merge. Nada de texto por aprovar com dados sensíveis.');
if (!pastas.length && !htmlRaiz.length) alertas.push('Não encontrei as páginas nas pastas habituais: ver a estrutura com a pessoa antes de escrever.');

const ultimos = git(['log', '-5', '--format=%h %ad %s', '--date=short']).split('\n');
const linhas = [
  ['Repositório', `${repo} (${info.private ? 'privado' : 'público'})`],
  ['Ramo principal', `${principal} · protegido: ${protegido}`],
  ['Tipo de site', tipo],
  ['Páginas e artigos', [...pastas, ...(htmlRaiz.length ? [`raiz (${htmlRaiz.length} .html)`] : [])].join(', ') || 'não encontrei'],
  ['Publicação', publicacao],
  ['Site', info.homepage || '—'],
  ['Cópia local', `clientes/${cliente}/repo/`],
];
console.log(`\n  cliente ${cliente} · repositório ${enderecoRepo()}\n`);
for (const [k, v] of linhas) console.log(`  ${k.padEnd(18)} ${v}`);
console.log(`\n  Últimas alterações:\n${ultimos.map((l) => `    ${l}`).join('\n')}`);
console.log(alertas.length ? `\n  Alertas:\n${alertas.map((a) => `  - ${a}`).join('\n')}\n` : '\n  Sem alertas.\n');
writeFileSync(`${pasta}/levantamento.md`, `# Levantamento do repositório GitHub\n\n${new Date().toLocaleDateString('pt-PT')} · só leitura\n\n| | |\n|---|---|\n${linhas.map(([k, v]) => `| ${k} | ${v} |`).join('\n')}\n\n## Últimas alterações\n\n${ultimos.map((l) => `- ${l}`).join('\n')}\n${alertas.length ? `\n## Alertas\n\n${alertas.map((a) => `- ${a}`).join('\n')}\n` : ''}`);
