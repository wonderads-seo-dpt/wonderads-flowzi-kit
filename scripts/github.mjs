// Ligação ao repositório GitHub de um site em código (HTML, Astro, Next.js, Hugo...) do cliente activo.
// A tranca: o kit trabalha numa cópia do repositório em clientes/<cliente>/repo/, sempre num ramo kit/...,
// e entrega por Pull Request. Nunca grava no ramo principal, nunca faz merge, nunca força (--force):
// o merge é a publicação, e é um acto humano, no GitHub.
// A chave é um token "fine-grained" só deste repositório, gravado no .env pelo ligacao.mjs. Vai para o git por
// variáveis de ambiente do próprio processo: nunca fica no endereço do repositório nem na configuração do git.
import { existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { activo, pastaDe, raiz } from './clientes.mjs';

export { raiz };
export const cliente = activo();
export const pasta = cliente ? pastaDe(cliente) : '';
export const copiaLocal = pasta ? `${pasta}/repo` : '';
export const PREFIXO = 'kit/';

const env = {};
let envRepetido = '';
if (pasta && existsSync(`${pasta}/.env`)) {
  for (const linha of readFileSync(`${pasta}/.env`, 'utf8').replace(/^﻿/, '').split(/\r?\n/)) {
    const m = linha.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (!m) continue;
    if (Object.hasOwn(env, m[1])) envRepetido = m[1];
    env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const repoValido = (r) => /^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/.test(r) && !/\.\./.test(r);
export const repo = String(env.GITHUB_REPO || '');
const token = String(env.GITHUB_TOKEN || '');

process.on('uncaughtException', (e) => {
  console.error(`\n  Erro: ${e.message}\n`);
  process.exit(1);
});

export function exigirRepo() {
  if (!cliente) {
    console.error('\n  Nenhum cliente activo. Usar /cliente para escolher ou criar um.\n');
    process.exit(1);
  }
  if (!repo) {
    console.error(`\n  O cliente ${cliente} não está ligado a um repositório GitHub. Usar /github-ligar.\n`);
    process.exit(1);
  }
  if (!repoValido(repo) || !/^github_pat_\w{20,}$/.test(token) || envRepetido) {
    console.error(`\n  A ligação de ${cliente} ao GitHub está incompleta. Voltar a correr node scripts/ligacao.mjs num terminal à parte (/github-ligar).\n`);
    process.exit(1);
  }
}

export const enderecoRepo = () => `https://github.com/${repo}`;

// ---------- API do GitHub: só estes pedidos ----------

const API = 'https://api.github.com';
async function api(metodo, caminho, corpo) {
  if (!repoValido(repo) || envRepetido) throw new Error('Ligação ao GitHub inválida. Voltar a ligar com /github-ligar.');
  let r;
  try {
    r = await fetch(`${API}${caminho}`, {
      method: metodo,
      redirect: 'manual',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'kit-agencia',
        ...(corpo ? { 'Content-Type': 'application/json' } : {}),
      },
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
  } catch (e) {
    throw new Error(`Não consegui chegar ao GitHub (${e.cause?.code || e.message}). Confirmar a internet.`);
  }
  const t = await r.text();
  let d = null;
  try { d = t ? JSON.parse(t) : null; } catch {}
  if (r.status === 401) throw new Error('O GitHub recusou a chave (401). O token pode ter expirado ou sido apagado: criar outro e voltar a ligar (/github-ligar).');
  if (r.status === 403 || r.status === 404) {
    const e = new Error(`O GitHub recusou o pedido (${r.status}: ${d?.message || 'sem detalhe'}). O token tem de ter acesso a ${repo}, com Contents e Pull requests em "Read and write".`);
    e.status = r.status;
    throw e;
  }
  if (r.status >= 300 && r.status < 400) throw new Error(`O repositório mudou de sítio (${r.status}). Confirmar o nome dono/repositório e voltar a ligar.`);
  if (!r.ok) {
    const e = new Error(`GitHub: ${d?.message || `código ${r.status}`}${d?.errors ? ` (${d.errors.map((x) => x.message || x.code).join('; ')})` : ''}`);
    e.status = r.status;
    throw e;
  }
  return d;
}

export const lerRepo = () => api('GET', `/repos/${repo}`);
export const lerRamo = (ramo) => api('GET', `/repos/${repo}/branches/${encodeURIComponent(ramo)}`);
export const prsDoRamo = (ramo, estado = 'all') => api('GET', `/repos/${repo}/pulls?state=${estado}&head=${encodeURIComponent(`${repo.split('/')[0]}:${ramo}`)}`);
export const prsDoKit = () => api('GET', `/repos/${repo}/pulls?state=all&per_page=50&sort=updated&direction=desc`)
  .then((l) => l.filter((p) => p.head?.ref?.startsWith(PREFIXO)));

export async function abrirPr({ titulo, ramo, base, corpo }) {
  if (!ramo.startsWith(PREFIXO)) throw new Error(`Só se abrem Pull Requests de ramos ${PREFIXO}...`);
  try {
    return await api('POST', `/repos/${repo}/pulls`, { title: titulo, head: ramo, base, body: corpo, draft: true });
  } catch (e) {
    // Em repositórios privados de contas gratuitas não há Pull Requests em rascunho: abre-se um normal.
    if (e.status === 422 && /draft/i.test(e.message)) return api('POST', `/repos/${repo}/pulls`, { title: titulo, head: ramo, base, body: corpo });
    throw e;
  }
}

// ---------- git, na cópia local ----------

// O token vai em variáveis de ambiente do git (GIT_CONFIG_*), só para github.com, e nunca se usa
// a password guardada no computador (credential.helper vazio): o kit só chega onde o token chega.
function ambienteGit() {
  const basico = Buffer.from(`x-access-token:${token}`).toString('base64');
  return {
    ...process.env,
    GIT_TERMINAL_PROMPT: '0',
    GCM_INTERACTIVE: 'never',
    GIT_CONFIG_COUNT: '3',
    GIT_CONFIG_KEY_0: 'credential.helper',
    GIT_CONFIG_VALUE_0: '',
    GIT_CONFIG_KEY_1: 'http.https://github.com/.extraheader',
    GIT_CONFIG_VALUE_1: `AUTHORIZATION: basic ${basico}`,
    GIT_CONFIG_KEY_2: 'core.autocrlf',
    GIT_CONFIG_VALUE_2: 'false',
  };
}

export function git(args, { cwd = copiaLocal, permitirFalha = false } = {}) {
  // Nada de forçar nem de mexer no ramo principal, venha de onde vier o pedido.
  if (args[0] === 'push' && args.some((a) => /^(-f|--force.*|--mirror|--all|--delete|-d)$/.test(a) || a.startsWith('+') || a.startsWith(':'))) {
    throw new Error('O kit nunca força nem apaga ramos no GitHub.');
  }
  const r = spawnSync('git', args, { cwd, env: ambienteGit(), encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.error) throw new Error(r.error.code === 'ENOENT' ? 'O git não está instalado neste computador. Instalar em https://git-scm.com e voltar a tentar.' : r.error.message);
  const saida = `${r.stdout || ''}${r.stderr || ''}`.replaceAll(token, '***');
  if (r.status !== 0 && !permitirFalha) throw new Error(`git ${args[0]}: ${saida.trim().split('\n').slice(-3).join(' ')}`);
  return permitirFalha ? { ok: r.status === 0, saida: (r.stdout || '').trim() } : (r.stdout || '').trim();
}

export const temCopia = () => Boolean(copiaLocal) && existsSync(`${copiaLocal}/.git`);
export const ramoActual = () => git(['rev-parse', '--abbrev-ref', 'HEAD']);
export const alteracoesPorGravar = () => git(['status', '--porcelain']);

// Clona (na primeira vez) ou actualiza a cópia local. Devolve o ramo principal.
export async function prepararCopia() {
  const info = await lerRepo();
  const principal = info.default_branch;
  if (!temCopia()) {
    git(['clone', '--filter=blob:none', `https://github.com/${repo}.git`, copiaLocal], { cwd: pasta });
  } else {
    const origem = git(['remote', 'get-url', 'origin']);
    if (origem.toLowerCase() !== `https://github.com/${repo}.git`.toLowerCase()) {
      throw new Error(`A cópia em clientes/${cliente}/repo/ é de outro repositório (${origem}). Mudar o nome da pasta e voltar a correr.`);
    }
    git(['fetch', '--prune', 'origin']);
  }
  return { info, principal };
}

// O que um Pull Request do kit não leva: segredos, automatismos e configuração de publicação.
export const PROIBIDOS = [
  [/(^|\/)\.env(\.|$)/i, 'ficheiro de segredos (.env)'],
  [/^\.github\//i, 'automatismos do GitHub (.github/): mudam-se à mão, por quem gere o repositório'],
  [/(^|\/)(CNAME|vercel\.json|netlify\.toml|_redirects|wrangler\.toml)$/i, 'configuração de domínio ou de alojamento'],
  [/\.(pem|key|p12|pfx)$/i, 'chave ou certificado'],
];
// O que passa, mas fica assinalado no Pull Request para quem o revê.
export const TECNICOS = /(^|\/)(package(-lock)?\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb|[\w.-]+\.config\.(m?js|cjs|ts|mts)|tsconfig\.json|Gemfile(\.lock)?|go\.(mod|sum)|requirements\.txt|composer\.(json|lock)|_config\.ya?ml|hugo\.(toml|ya?ml)|config\.toml)$/i;
export const SEGREDOS = /(github_pat_\w{20,}|ghp_\w{30,}|gho_\w{30,}|sk_live_\w{10,}|rk_live_\w{10,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----|xox[abp]-\w{10,}|AIza[0-9A-Za-z_-]{35}|shpat_\w{20,}|shpss_\w{20,})/;
