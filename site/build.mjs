import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const distDir = path.join(__dirname, 'dist');

function readText(relPath) {
  return fs.readFileSync(path.join(repoRoot, relPath), 'utf8').replace(/\r\n/g, '\n');
}

function replaceMermaid(md, diagramMap) {
  let index = 0;
  return md.replace(/```mermaid[\s\S]*?```/g, () => {
    const key = diagramMap[index++];
    return key ? `{{DIAGRAM:${key}}}` : '';
  });
}

function stripTopBannerHtml(md) {
  return md.replace(/<div align="center">[\s\S]*?<\/div>\s*/i, '').trimStart();
}

const docsSpec = [
  { id: 'readme', group: 'overview', tag: '', fileEn: 'README.md', filePt: 'README.pt-BR.md',
    titleEn: 'Overview', titlePt: 'Visão geral', diagrams: ['arch'], stripHtml: true },
  { id: '01', group: 'guide', tag: '01', fileEn: 'docs/01-how-it-works.md', filePt: 'docs/pt-BR/01-como-funciona.md',
    titleEn: '1. How it works', titlePt: '1. Como funciona', diagrams: ['seq', 'pubflow'] },
  { id: '02', group: 'guide', tag: '02', fileEn: 'docs/02-local-lab.md', filePt: 'docs/pt-BR/02-laboratorio-local.md',
    titleEn: '2. Local lab', titlePt: '2. Laboratório local', diagrams: [] },
  { id: '03', group: 'guide', tag: '03', fileEn: 'docs/03-prepare-your-application.md', filePt: 'docs/pt-BR/03-prepare-sua-aplicacao.md',
    titleEn: '3. Prepare your application', titlePt: '3. Prepare sua aplicação', diagrams: [] },
  { id: '04', group: 'guide', tag: '04', fileEn: 'docs/04-installation.md', filePt: 'docs/pt-BR/04-instalacao.md',
    titleEn: '4. Installation', titlePt: '4. Instalação', diagrams: ['install'] },
  { id: '05', group: 'guide', tag: '05', fileEn: 'docs/05-publish-and-roll-back.md', filePt: 'docs/pt-BR/05-publicar-e-reverter.md',
    titleEn: '5. Publish and roll back', titlePt: '5. Publicar e reverter', diagrams: [] },
  { id: '06', group: 'guide', tag: '06', fileEn: 'docs/06-jobs-and-database.md', filePt: 'docs/pt-BR/06-tarefas-e-banco.md',
    titleEn: '6. Background jobs and database', titlePt: '6. Tarefas e banco de dados', diagrams: ['expand'] },
  { id: '07', group: 'guide', tag: '07', fileEn: 'docs/07-security.md', filePt: 'docs/pt-BR/07-seguranca.md',
    titleEn: '7. Security', titlePt: '7. Segurança', diagrams: [] },
  { id: '08', group: 'guide', tag: '08', fileEn: 'docs/08-troubleshooting.md', filePt: 'docs/pt-BR/08-solucao-de-problemas.md',
    titleEn: '8. Troubleshooting', titlePt: '8. Solução de problemas', diagrams: [] },
  { id: '09', group: 'guide', tag: '09', fileEn: 'docs/09-checklists.md', filePt: 'docs/pt-BR/09-listas-de-verificacao.md',
    titleEn: '9. Checklists', titlePt: '9. Listas de verificação', diagrams: [] },
  { id: 'contributing', group: 'extra', tag: '', fileEn: 'CONTRIBUTING.md', filePt: 'CONTRIBUTING.pt-BR.md',
    titleEn: 'Contributing', titlePt: 'Contribuir', diagrams: [] }
];

const docs = docsSpec.map(spec => {
  let en = readText(spec.fileEn);
  let pt = readText(spec.filePt);
  if (spec.stripHtml) {
    en = stripTopBannerHtml(en);
    pt = stripTopBannerHtml(pt);
  }
  en = replaceMermaid(en, spec.diagrams);
  pt = replaceMermaid(pt, spec.diagrams);
  return {
    id: spec.id,
    group: spec.group,
    tag: spec.tag,
    fileEn: spec.fileEn,
    filePt: spec.filePt,
    titleEn: spec.titleEn,
    titlePt: spec.titlePt,
    en,
    pt
  };
});

const samples = [
  { id: 'config', titleEn: 'Sample configuration', titlePt: 'Configuração de exemplo', path: 'config/ab.config.sample.json', lang: 'json', code: readText('config/ab.config.sample.json') },
  { id: 'warmup', titleEn: 'Warm-up controller (ASP.NET)', titlePt: 'Página de aquecimento (ASP.NET)', path: 'samples/aspnet-framework/WarmupController.cs', lang: 'csharp', code: readText('samples/aspnet-framework/WarmupController.cs') },
  { id: 'jobs', titleEn: 'Job runner fail-safe (Hangfire)', titlePt: 'Executor de tarefas com proteção contra duplicidade (Hangfire)', path: 'samples/aspnet-framework/JobRunner.cs', lang: 'csharp', code: readText('samples/aspnet-framework/JobRunner.cs') },
  { id: 'sql1', titleEn: 'SQL 1: Expand', titlePt: 'SQL 1: Expandir', path: 'samples/sql/01-expand.sql', lang: 'sql', code: readText('samples/sql/01-expand.sql') },
  { id: 'sql2', titleEn: 'SQL 2: Backfill', titlePt: 'SQL 2: Preencher em lotes', path: 'samples/sql/02-backfill.sql', lang: 'sql', code: readText('samples/sql/02-backfill.sql') },
  { id: 'sql3', titleEn: 'SQL 3: Contract', titlePt: 'SQL 3: Contrair', path: 'samples/sql/03-contract.sql', lang: 'sql', code: readText('samples/sql/03-contract.sql') }
];

fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

for (const asset of ['index.html', 'styles.css', 'app.js', 'favicon.svg']) {
  fs.copyFileSync(path.join(__dirname, asset), path.join(distDir, asset));
}

const payload = { generatedAt: new Date().toISOString(), docs, samples };
fs.writeFileSync(path.join(distDir, 'content.js'), 'window.SITE_CONTENT = ' + JSON.stringify(payload) + ';\n', 'utf8');
fs.writeFileSync(path.join(distDir, '.nojekyll'), '', 'utf8');

console.log(`Built GitHub Pages bundle in ${distDir} (${docs.length} docs, ${samples.length} code samples).`);
