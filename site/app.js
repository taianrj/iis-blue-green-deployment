(() => {
  'use strict';

  const CONTENT = window.SITE_CONTENT || { docs: [], samples: [] };
  const REPO_URL = 'https://github.com/taianrj/iis-blue-green-deployment';

  const UI = {
    en: {
      brandName: 'IIS Blue-Green Deployment',
      pageTitle: 'IIS Blue-Green Deployment · Zero-Downtime ASP.NET Releases on a Single Windows Server',
      navHome: 'Home', navDocs: 'Guide', navSamples: 'Code samples',
      heroTitle: 'Blue/Green deployment on a single IIS server',
      heroSub: 'Practical guide, PowerShell scripts, and local lab to publish ASP.NET releases during business hours without dropping users, using IIS, URL Rewrite, ARR, and Caddy on the same Windows Server.',
      ctaGuide: 'Start with chapter 1 →',
      simTitle: 'Interactive A/B switch diagram',
      simEntry: 'Fixed entry', simSel: 'Selector',
      simModeHealthy: 'Healthy build', simModeBroken: 'Broken build',
      simPub: 'Publish next version', simRoll: 'Roll back',
      pillarsTitle: 'Key design properties',
      pillarsSub: 'Extracted from running a real corporate ASP.NET system in production and rewritten into generic scripts.',
      pillars: [
        ['Zero-downtime switches', 'In-flight requests finish safely on the previous slot while new visitors land immediately on the warmed-up release.'],
        ['Same server, zero license cost', 'Uses IIS, URL Rewrite, ARR, and Caddy on the Windows Server you already pay for, with no containers required.'],
        ['Automatic safety net', 'Verifies every file hash, warms up the inactive slot, watches health after the switch, and rolls back on consecutive failures.'],
        ['Least-privilege operations', 'The switching mechanism is a marker file, so publishing does not require IIS administrator rights.']
      ],
      demoTitle: 'Run the local demo in two minutes',
      demoSub: 'Requires Node.js 22+. Nothing is installed or changed on your machine.',
      demoOutLabel: 'Expected output · demo/demo.js',
      openLab: 'Next: run the real IIS Express + Caddy lab →',
      chaptersTitle: 'Guide chapters',
      chaptersSub: 'Read in order the first time. Each chapter covers one concrete step from local testing to production checklists.',
      chapterDescs: {
        '01': 'The parts, request path, and why simpler shortcuts fall short.',
        '02': 'Practice publishing, breaking, and rolling back with IIS Express and Caddy.',
        '03': 'machineKey, sessions, uploads, warm-up checks, and CDN headers.',
        '04': 'Three isolated steps where only the final one touches the public site.',
        '05': 'Daily workflow, what stays preserved, and what ships during work hours.',
        '06': 'Single background job consumer and expand-and-contract SQL changes.',
        '07': 'Least-privilege publishing, preventing leaks, and remote deploy options.',
        '08': 'Symptom, root cause, fixes, and real PowerShell 5.1 gotchas.',
        '09': 'Printable checklists for readiness, cutover, releases, and monthly drills.'
      },
      searchPh: 'Search across all chapters…',
      noHits: 'No matching sections found.',
      grpOverview: 'Overview', grpGuide: 'Guide (9 chapters)', grpExtra: 'Project',
      viewSource: 'View source on GitHub ↗',
      samplesTitle: 'Ready-to-adapt code samples and configuration',
      samplesSub: 'Every file below comes straight from the repository so you can review and copy it into your own ASP.NET project.',
      copy: 'Copy', copied: 'Copied!',
      toggleTheme: 'Toggle theme',
      footerNote: 'MIT License · Built for Windows Server and IIS teams'
    },
    pt: {
      brandName: 'Publicação Blue/Green no IIS',
      pageTitle: 'Publicação Blue/Green no IIS · Deploy sem indisponibilidade em um único Windows Server',
      navHome: 'Início', navDocs: 'Guia', navSamples: 'Exemplos de código',
      heroTitle: 'Publicação Blue/Green em um único servidor IIS',
      heroSub: 'Guia prático, scripts PowerShell e laboratório local para publicar versões ASP.NET em horário comercial sem derrubar os usuários, usando IIS, URL Rewrite, ARR e Caddy no mesmo Windows Server.',
      ctaGuide: 'Começar pelo capítulo 1 →',
      simTitle: 'Diagrama interativo da troca A/B',
      simEntry: 'Entrada fixa', simSel: 'Seletor',
      simModeHealthy: 'Build saudável', simModeBroken: 'Build com defeito',
      simPub: 'Publicar próxima versão', simRoll: 'Reverter',
      pillarsTitle: 'Resumo técnico da arquitetura',
      pillarsSub: 'Extraído da operação real de um sistema corporativo em ASP.NET e reescrito em scripts genéricos para qualquer equipe.',
      pillars: [
        ['Troca sem indisponibilidade', 'Requisições em andamento terminam no lado anterior enquanto os novos acessos já caem na versão nova aquecida.'],
        ['Mesmo servidor, sem licença extra', 'Usa IIS, URL Rewrite, ARR e Caddy no Windows Server já existente, sem contêineres nem balanceador pago.'],
        ['Verificação antes e depois da troca', 'Confere o hash de cada arquivo, aquece o lado inativo, vigia a saúde após a troca e reverte sozinho diante de falhas seguidas.'],
        ['Publicação sem privilégio de administrador', 'A troca acontece por um arquivo marcador, então quem publica não precisa de permissão administrativa no IIS.']
      ],
      demoTitle: 'Teste local em dois minutos',
      demoSub: 'Requer Node.js 22+. Nada é instalado nem modificado no seu computador.',
      demoOutLabel: 'Saída esperada · demo/demo.js',
      openLab: 'Próximo passo: laboratório real com IIS Express e Caddy →',
      chaptersTitle: 'Capítulos do guia',
      chaptersSub: 'Leia na ordem na primeira vez. Cada capítulo cobre uma etapa prática, do teste local às listas de verificação em produção.',
      chapterDescs: {
        '01': 'As peças, o caminho da requisição e por que atalhos simples falham.',
        '02': 'Pratique publicar, quebrar e reverter com IIS Express e Caddy.',
        '03': 'machineKey, sessões, uploads, página de aquecimento e CDN.',
        '04': 'Três etapas isoladas em que só a última mexe no site público.',
        '05': 'Rotina diária, o que é preservado e o que sai em horário comercial.',
        '06': 'Consumidor único de fila e banco de dados com expandir e contrair.',
        '07': 'Menor privilégio na publicação, prevenção de vazamentos e deploy remoto.',
        '08': 'Sintoma, causa raiz, correção e surpresas reais do PowerShell 5.1.',
        '09': 'Listas prontas para preparo, virada, cada entrega e rotina mensal.'
      },
      searchPh: 'Buscar em todos os capítulos…',
      noHits: 'Nenhum trecho encontrado.',
      grpOverview: 'Visão geral', grpGuide: 'Guia (9 capítulos)', grpExtra: 'Projeto',
      viewSource: 'Ver arquivo no GitHub ↗',
      samplesTitle: 'Exemplos de código e configuração prontos para adaptar',
      samplesSub: 'Cada arquivo abaixo vem diretamente do repositório para você revisar e levar para a sua aplicação ASP.NET.',
      copy: 'Copiar', copied: 'Copiado!',
      toggleTheme: 'Alternar tema',
      footerNote: 'Licença MIT · Feito para equipes de Windows Server e IIS'
    }
  };

  const DIAGRAMS = {
    arch: {
      en: `<svg viewBox="0 0 860 220" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI, Arial, sans-serif">
        <defs><marker id="arr1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,1 L9,5 L0,9 z" fill="var(--svg-stroke)"/></marker>
        <marker id="arr1m" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,1 L9,5 L0,9 z" fill="var(--svg-stroke-muted)"/></marker></defs>
        <rect x="12" y="62" width="102" height="46" rx="23" fill="var(--svg-box-alt)" stroke="var(--svg-stroke)" stroke-width="1.6"/>
        <text x="63" y="90" text-anchor="middle" font-size="13" font-weight="600" fill="var(--svg-text)">Visitors</text>
        <line x1="114" y1="85" x2="176" y2="85" stroke="var(--svg-stroke)" stroke-width="1.8" marker-end="url(#arr1)"/>
        <text x="145" y="76" text-anchor="middle" font-size="11" fill="var(--svg-sub)">HTTPS</text>
        <rect x="180" y="52" width="142" height="66" rx="8" fill="var(--svg-box)" stroke="var(--svg-stroke)" stroke-width="1.6"/>
        <text x="251" y="79" text-anchor="middle" font-size="13" font-weight="600" fill="var(--svg-text)">Fixed Entry</text>
        <text x="251" y="99" text-anchor="middle" font-size="11" fill="var(--svg-sub)">IIS site + certificate</text>
        <line x1="322" y1="85" x2="394" y2="85" stroke="var(--svg-stroke)" stroke-width="1.8" marker-end="url(#arr1)"/>
        <text x="358" y="76" text-anchor="middle" font-size="11" fill="var(--svg-sub)">local HTTP</text>
        <polygon points="452,44 508,85 452,126 396,85" fill="var(--svg-box-warn)" stroke="var(--svg-stroke)" stroke-width="1.6"/>
        <text x="452" y="81" text-anchor="middle" font-size="12.5" font-weight="600" fill="var(--svg-text)">Selector</text>
        <text x="452" y="98" text-anchor="middle" font-size="11" fill="var(--svg-sub)">Caddy</text>
        <path d="M506,75 L574,40" stroke="var(--svg-stroke)" stroke-width="2" fill="none" marker-end="url(#arr1)"/>
        <text x="536" y="45" text-anchor="middle" font-size="11" font-weight="600" fill="var(--svg-stroke)">live traffic</text>
        <path d="M506,95 L574,126" stroke="var(--svg-stroke-muted)" stroke-width="1.6" stroke-dasharray="5,4" fill="none" marker-end="url(#arr1m)"/>
        <text x="534" y="132" text-anchor="middle" font-size="10.5" fill="var(--svg-sub)">warmed up</text>
        <rect x="578" y="14" width="114" height="54" rx="8" fill="var(--svg-box-ok)" stroke="var(--svg-stroke)" stroke-width="1.8"/>
        <text x="635" y="38" text-anchor="middle" font-size="13" font-weight="700" fill="var(--svg-text)">Slot A</text>
        <text x="635" y="55" text-anchor="middle" font-size="11" fill="var(--svg-sub)">version 1.4</text>
        <rect x="578" y="98" width="114" height="54" rx="8" fill="var(--svg-box)" stroke="var(--svg-stroke-muted)" stroke-width="1.5"/>
        <text x="635" y="122" text-anchor="middle" font-size="13" font-weight="600" fill="var(--svg-text)">Slot B</text>
        <text x="635" y="139" text-anchor="middle" font-size="11" fill="var(--svg-sub)">version 1.5</text>
        <rect x="556" y="166" width="156" height="44" rx="8" fill="var(--svg-box-alt)" stroke="var(--svg-stroke-muted)" stroke-width="1.4"/>
        <text x="634" y="185" text-anchor="middle" font-size="12" font-weight="600" fill="var(--svg-text)">Job runner</text>
        <text x="634" y="201" text-anchor="middle" font-size="10.5" fill="var(--svg-sub)">dedicated pool</text>
        <path d="M692,41 L744,98" stroke="var(--svg-stroke)" stroke-width="1.5" fill="none" marker-end="url(#arr1)"/>
        <path d="M692,125 L744,116" stroke="var(--svg-stroke-muted)" stroke-width="1.5" fill="none" marker-end="url(#arr1m)"/>
        <path d="M712,186 L748,140" stroke="var(--svg-stroke-muted)" stroke-width="1.5" fill="none" marker-end="url(#arr1m)"/>
        <rect x="748" y="80" width="102" height="68" rx="14" fill="var(--svg-box)" stroke="var(--svg-stroke)" stroke-width="1.6"/>
        <text x="799" y="108" text-anchor="middle" font-size="12" font-weight="600" fill="var(--svg-text)">Database</text>
        <text x="799" y="126" text-anchor="middle" font-size="10.5" fill="var(--svg-sub)">&amp; shared files</text>
      </svg>`,
      pt: `<svg viewBox="0 0 860 220" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI, Arial, sans-serif">
        <defs><marker id="arr1p" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,1 L9,5 L0,9 z" fill="var(--svg-stroke)"/></marker>
        <marker id="arr1mp" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,1 L9,5 L0,9 z" fill="var(--svg-stroke-muted)"/></marker></defs>
        <rect x="12" y="62" width="102" height="46" rx="23" fill="var(--svg-box-alt)" stroke="var(--svg-stroke)" stroke-width="1.6"/>
        <text x="63" y="90" text-anchor="middle" font-size="13" font-weight="600" fill="var(--svg-text)">Visitantes</text>
        <line x1="114" y1="85" x2="176" y2="85" stroke="var(--svg-stroke)" stroke-width="1.8" marker-end="url(#arr1p)"/>
        <text x="145" y="76" text-anchor="middle" font-size="11" fill="var(--svg-sub)">HTTPS</text>
        <rect x="180" y="52" width="142" height="66" rx="8" fill="var(--svg-box)" stroke="var(--svg-stroke)" stroke-width="1.6"/>
        <text x="251" y="79" text-anchor="middle" font-size="13" font-weight="600" fill="var(--svg-text)">Entrada fixa</text>
        <text x="251" y="99" text-anchor="middle" font-size="11" fill="var(--svg-sub)">site IIS + certificado</text>
        <line x1="322" y1="85" x2="394" y2="85" stroke="var(--svg-stroke)" stroke-width="1.8" marker-end="url(#arr1p)"/>
        <text x="358" y="76" text-anchor="middle" font-size="11" fill="var(--svg-sub)">HTTP local</text>
        <polygon points="452,44 508,85 452,126 396,85" fill="var(--svg-box-warn)" stroke="var(--svg-stroke)" stroke-width="1.6"/>
        <text x="452" y="81" text-anchor="middle" font-size="12.5" font-weight="600" fill="var(--svg-text)">Seletor</text>
        <text x="452" y="98" text-anchor="middle" font-size="11" fill="var(--svg-sub)">Caddy</text>
        <path d="M506,75 L574,40" stroke="var(--svg-stroke)" stroke-width="2" fill="none" marker-end="url(#arr1p)"/>
        <text x="536" y="45" text-anchor="middle" font-size="11" font-weight="600" fill="var(--svg-stroke)">no ar</text>
        <path d="M506,95 L574,126" stroke="var(--svg-stroke-muted)" stroke-width="1.6" stroke-dasharray="5,4" fill="none" marker-end="url(#arr1mp)"/>
        <text x="534" y="132" text-anchor="middle" font-size="10.5" fill="var(--svg-sub)">em preparo</text>
        <rect x="578" y="14" width="114" height="54" rx="8" fill="var(--svg-box-ok)" stroke="var(--svg-stroke)" stroke-width="1.8"/>
        <text x="635" y="38" text-anchor="middle" font-size="13" font-weight="700" fill="var(--svg-text)">Lado A</text>
        <text x="635" y="55" text-anchor="middle" font-size="11" fill="var(--svg-sub)">versão 1.4</text>
        <rect x="578" y="98" width="114" height="54" rx="8" fill="var(--svg-box)" stroke="var(--svg-stroke-muted)" stroke-width="1.5"/>
        <text x="635" y="122" text-anchor="middle" font-size="13" font-weight="600" fill="var(--svg-text)">Lado B</text>
        <text x="635" y="139" text-anchor="middle" font-size="11" fill="var(--svg-sub)">versão 1.5</text>
        <rect x="556" y="166" width="156" height="44" rx="8" fill="var(--svg-box-alt)" stroke="var(--svg-stroke-muted)" stroke-width="1.4"/>
        <text x="634" y="185" text-anchor="middle" font-size="12" font-weight="600" fill="var(--svg-text)">Executor de tarefas</text>
        <text x="634" y="201" text-anchor="middle" font-size="10.5" fill="var(--svg-sub)">pool dedicado</text>
        <path d="M692,41 L744,98" stroke="var(--svg-stroke)" stroke-width="1.5" fill="none" marker-end="url(#arr1p)"/>
        <path d="M692,125 L744,116" stroke="var(--svg-stroke-muted)" stroke-width="1.5" fill="none" marker-end="url(#arr1mp)"/>
        <path d="M712,186 L748,140" stroke="var(--svg-stroke-muted)" stroke-width="1.5" fill="none" marker-end="url(#arr1mp)"/>
        <rect x="748" y="80" width="102" height="68" rx="14" fill="var(--svg-box)" stroke="var(--svg-stroke)" stroke-width="1.6"/>
        <text x="799" y="106" text-anchor="middle" font-size="12" font-weight="600" fill="var(--svg-text)">Banco e</text>
        <text x="799" y="123" text-anchor="middle" font-size="10.5" fill="var(--svg-sub)">arquivos</text>
        <text x="799" y="138" text-anchor="middle" font-size="10.5" fill="var(--svg-sub)">compartilhados</text>
      </svg>`
    },
    seq: {
      en: `<svg viewBox="0 0 820 326" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI, Arial, sans-serif">
        <defs><marker id="arrs" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="var(--svg-stroke)"/></marker></defs>
        <g font-size="12" font-weight="600" fill="var(--svg-text)">
          <rect x="20" y="12" width="100" height="32" rx="6" fill="var(--svg-box-alt)" stroke="var(--svg-stroke)"/><text x="70" y="33" text-anchor="middle">Visitor</text>
          <rect x="190" y="12" width="110" height="32" rx="6" fill="var(--svg-box)" stroke="var(--svg-stroke)"/><text x="245" y="33" text-anchor="middle">Entry (IIS)</text>
          <rect x="370" y="12" width="120" height="32" rx="6" fill="var(--svg-box-warn)" stroke="var(--svg-stroke)"/><text x="430" y="33" text-anchor="middle">Selector (Caddy)</text>
          <rect x="555" y="12" width="95" height="32" rx="6" fill="var(--svg-box-ok)" stroke="var(--svg-stroke)"/><text x="602" y="33" text-anchor="middle">Slot A</text>
          <rect x="700" y="12" width="95" height="32" rx="6" fill="var(--svg-box)" stroke="var(--svg-stroke-muted)"/><text x="747" y="33" text-anchor="middle">Slot B</text>
        </g>
        <g stroke="var(--svg-stroke-muted)" stroke-dasharray="4,4"><line x1="70" y1="44" x2="70" y2="314"/><line x1="245" y1="44" x2="245" y2="314"/><line x1="430" y1="44" x2="430" y2="314"/><line x1="602" y1="44" x2="602" y2="314"/><line x1="747" y1="44" x2="747" y2="314"/></g>
        <line x1="70" y1="74" x2="241" y2="74" stroke="var(--svg-stroke)" stroke-width="1.6" marker-end="url(#arrs)"/><text x="155" y="67" text-anchor="middle" font-size="11" fill="var(--svg-text)">GET https://www.example.com/orders</text>
        <line x1="245" y1="106" x2="426" y2="106" stroke="var(--svg-stroke)" stroke-width="1.6" marker-end="url(#arrs)"/><text x="335" y="99" text-anchor="middle" font-size="10.5" fill="var(--svg-text)">http://127.0.0.1:18080/orders + seal + client IP</text>
        <rect x="330" y="116" width="200" height="24" rx="4" fill="var(--svg-box-warn)" stroke="var(--svg-stroke-muted)"/><text x="430" y="132" text-anchor="middle" font-size="10.5" fill="var(--svg-text)">Does state/active-B exist? No</text>
        <line x1="430" y1="158" x2="598" y2="158" stroke="var(--svg-stroke)" stroke-width="1.6" marker-end="url(#arrs)"/><text x="514" y="152" text-anchor="middle" font-size="11" fill="var(--svg-text)">same request</text>
        <rect x="495" y="166" width="215" height="32" rx="4" fill="var(--svg-box-ok)" stroke="var(--svg-stroke-muted)"/><text x="602" y="180" text-anchor="middle" font-size="10" fill="var(--svg-text)">Checks seal and restores host,</text><text x="602" y="193" text-anchor="middle" font-size="10" fill="var(--svg-text)">HTTPS and client address</text>
        <line x1="602" y1="214" x2="74" y2="214" stroke="var(--svg-stroke)" stroke-width="1.5" stroke-dasharray="5,3" marker-end="url(#arrs)"/><text x="336" y="208" text-anchor="middle" font-size="11" fill="var(--svg-sub)">response</text>
        <rect x="295" y="226" width="270" height="24" rx="4" fill="var(--svg-box-alt)" stroke="var(--svg-stroke)"/><text x="430" y="242" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--svg-text)">A publication creates state/active-B</text>
        <line x1="70" y1="274" x2="241" y2="274" stroke="var(--svg-stroke)" stroke-width="1.6" marker-end="url(#arrs)"/><text x="155" y="268" text-anchor="middle" font-size="11" fill="var(--svg-text)">next request</text>
        <line x1="245" y1="286" x2="426" y2="286" stroke="var(--svg-stroke)" stroke-width="1.6" marker-end="url(#arrs)"/>
        <line x1="430" y1="302" x2="743" y2="302" stroke="var(--svg-stroke)" stroke-width="1.8" marker-end="url(#arrs)"/><text x="590" y="296" text-anchor="middle" font-size="11" font-weight="600" fill="var(--svg-stroke)">now slot B answers</text>
      </svg>`,
      pt: `<svg viewBox="0 0 820 326" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI, Arial, sans-serif">
        <defs><marker id="arrsp" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="var(--svg-stroke)"/></marker></defs>
        <g font-size="12" font-weight="600" fill="var(--svg-text)">
          <rect x="20" y="12" width="100" height="32" rx="6" fill="var(--svg-box-alt)" stroke="var(--svg-stroke)"/><text x="70" y="33" text-anchor="middle">Visitante</text>
          <rect x="190" y="12" width="110" height="32" rx="6" fill="var(--svg-box)" stroke="var(--svg-stroke)"/><text x="245" y="33" text-anchor="middle">Entrada (IIS)</text>
          <rect x="370" y="12" width="120" height="32" rx="6" fill="var(--svg-box-warn)" stroke="var(--svg-stroke)"/><text x="430" y="33" text-anchor="middle">Seletor (Caddy)</text>
          <rect x="555" y="12" width="95" height="32" rx="6" fill="var(--svg-box-ok)" stroke="var(--svg-stroke)"/><text x="602" y="33" text-anchor="middle">Lado A</text>
          <rect x="700" y="12" width="95" height="32" rx="6" fill="var(--svg-box)" stroke="var(--svg-stroke-muted)"/><text x="747" y="33" text-anchor="middle">Lado B</text>
        </g>
        <g stroke="var(--svg-stroke-muted)" stroke-dasharray="4,4"><line x1="70" y1="44" x2="70" y2="314"/><line x1="245" y1="44" x2="245" y2="314"/><line x1="430" y1="44" x2="430" y2="314"/><line x1="602" y1="44" x2="602" y2="314"/><line x1="747" y1="44" x2="747" y2="314"/></g>
        <line x1="70" y1="74" x2="241" y2="74" stroke="var(--svg-stroke)" stroke-width="1.6" marker-end="url(#arrsp)"/><text x="155" y="67" text-anchor="middle" font-size="11" fill="var(--svg-text)">GET https://www.example.com/orders</text>
        <line x1="245" y1="106" x2="426" y2="106" stroke="var(--svg-stroke)" stroke-width="1.6" marker-end="url(#arrsp)"/><text x="335" y="99" text-anchor="middle" font-size="10.5" fill="var(--svg-text)">http://127.0.0.1:18080/orders + selo + IP do cliente</text>
        <rect x="320" y="116" width="220" height="24" rx="4" fill="var(--svg-box-warn)" stroke="var(--svg-stroke-muted)"/><text x="430" y="132" text-anchor="middle" font-size="10.5" fill="var(--svg-text)">O arquivo state/active-B existe? Não</text>
        <line x1="430" y1="158" x2="598" y2="158" stroke="var(--svg-stroke)" stroke-width="1.6" marker-end="url(#arrsp)"/><text x="514" y="152" text-anchor="middle" font-size="11" fill="var(--svg-text)">mesma requisição</text>
        <rect x="490" y="166" width="225" height="32" rx="4" fill="var(--svg-box-ok)" stroke="var(--svg-stroke-muted)"/><text x="602" y="180" text-anchor="middle" font-size="10" fill="var(--svg-text)">Confere o selo e restaura host,</text><text x="602" y="193" text-anchor="middle" font-size="10" fill="var(--svg-text)">HTTPS e endereço do visitante</text>
        <line x1="602" y1="214" x2="74" y2="214" stroke="var(--svg-stroke)" stroke-width="1.5" stroke-dasharray="5,3" marker-end="url(#arrsp)"/><text x="336" y="208" text-anchor="middle" font-size="11" fill="var(--svg-sub)">resposta</text>
        <rect x="290" y="226" width="280" height="24" rx="4" fill="var(--svg-box-alt)" stroke="var(--svg-stroke)"/><text x="430" y="242" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--svg-text)">Uma publicação cria state/active-B</text>
        <line x1="70" y1="274" x2="241" y2="274" stroke="var(--svg-stroke)" stroke-width="1.6" marker-end="url(#arrsp)"/><text x="155" y="268" text-anchor="middle" font-size="11" fill="var(--svg-text)">próxima requisição</text>
        <line x1="245" y1="286" x2="426" y2="286" stroke="var(--svg-stroke)" stroke-width="1.6" marker-end="url(#arrsp)"/>
        <line x1="430" y1="302" x2="743" y2="302" stroke="var(--svg-stroke)" stroke-width="1.8" marker-end="url(#arrsp)"/><text x="590" y="296" text-anchor="middle" font-size="11" font-weight="600" fill="var(--svg-stroke)">agora o lado B responde</text>
      </svg>`
    },
    pubflow: {
      en: `<svg viewBox="0 0 820 265" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI, Arial, sans-serif">
        <defs><marker id="arrf" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="var(--svg-stroke)"/></marker></defs>
        <rect x="14" y="22" width="110" height="44" rx="8" fill="var(--svg-box-alt)" stroke="var(--svg-stroke)" stroke-width="1.5"/><text x="69" y="48" text-anchor="middle" font-size="12" font-weight="600" fill="var(--svg-text)">Package .zip</text>
        <line x1="124" y1="44" x2="158" y2="44" stroke="var(--svg-stroke)" stroke-width="1.6" marker-end="url(#arrf)"/>
        <rect x="162" y="16" width="142" height="56" rx="8" fill="var(--svg-box-warn)" stroke="var(--svg-stroke)" stroke-width="1.5"/><text x="233" y="40" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--svg-text)">Valid package,</text><text x="233" y="57" text-anchor="middle" font-size="11" fill="var(--svg-sub)">RAM &amp; disk OK?</text>
        <line x1="233" y1="72" x2="233" y2="122" stroke="var(--svg-stroke-muted)" stroke-width="1.5" marker-end="url(#arrf)"/><text x="248" y="102" font-size="10.5" fill="var(--svg-sub)">no</text>
        <rect x="162" y="126" width="142" height="44" rx="8" fill="var(--svg-box-err)" stroke="var(--svg-stroke-muted)"/><text x="233" y="146" text-anchor="middle" font-size="11" font-weight="600" fill="var(--svg-text)">Refused.</text><text x="233" y="161" text-anchor="middle" font-size="10.5" fill="var(--svg-sub)">Nothing changed</text>
        <line x1="304" y1="44" x2="342" y2="44" stroke="var(--svg-stroke)" stroke-width="1.6" marker-end="url(#arrf)"/><text x="323" y="36" text-anchor="middle" font-size="10.5" fill="var(--svg-sub)">yes</text>
        <rect x="346" y="16" width="152" height="56" rx="8" fill="var(--svg-box)" stroke="var(--svg-stroke)" stroke-width="1.5"/><text x="422" y="40" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--svg-text)">Prepare inactive slot</text><text x="422" y="57" text-anchor="middle" font-size="11" fill="var(--svg-sub)">&amp; verify every hash</text>
        <line x1="498" y1="44" x2="532" y2="44" stroke="var(--svg-stroke)" stroke-width="1.6" marker-end="url(#arrf)"/>
        <rect x="536" y="16" width="124" height="56" rx="8" fill="var(--svg-box-warn)" stroke="var(--svg-stroke)" stroke-width="1.5"/><text x="598" y="40" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--svg-text)">Healthy after</text><text x="598" y="57" text-anchor="middle" font-size="11" fill="var(--svg-sub)">starting?</text>
        <line x1="598" y1="72" x2="598" y2="122" stroke="var(--svg-stroke-muted)" stroke-width="1.5" marker-end="url(#arrf)"/><text x="613" y="102" font-size="10.5" fill="var(--svg-sub)">no</text>
        <rect x="522" y="126" width="152" height="44" rx="8" fill="var(--svg-box-err)" stroke="var(--svg-stroke-muted)"/><text x="598" y="146" text-anchor="middle" font-size="11" font-weight="600" fill="var(--svg-text)">Refused.</text><text x="598" y="161" text-anchor="middle" font-size="10" fill="var(--svg-sub)">Users stayed on old version</text>
        <line x1="660" y1="44" x2="704" y2="44" stroke="var(--svg-stroke)" stroke-width="1.6" marker-end="url(#arrf)"/><text x="682" y="36" text-anchor="middle" font-size="10.5" fill="var(--svg-sub)">yes</text>
        <rect x="708" y="22" width="96" height="44" rx="8" fill="var(--svg-box-alt)" stroke="var(--svg-stroke)" stroke-width="1.8"/><text x="756" y="48" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--svg-text)">Switch</text>
        <line x1="756" y1="66" x2="756" y2="196" stroke="var(--svg-stroke)" stroke-width="1.6" marker-end="url(#arrf)"/>
        <rect x="596" y="200" width="208" height="48" rx="8" fill="var(--svg-box-warn)" stroke="var(--svg-stroke)" stroke-width="1.5"/><text x="700" y="221" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--svg-text)">Confirm new slot + 10 min watch</text><text x="700" y="238" text-anchor="middle" font-size="10.5" fill="var(--svg-sub)">2 failures in a row -> auto rollback</text>
        <line x1="596" y1="224" x2="492" y2="224" stroke="var(--svg-stroke-muted)" stroke-width="1.5" marker-end="url(#arrf)"/><text x="546" y="216" text-anchor="middle" font-size="10.5" fill="var(--svg-sub)">failure</text>
        <rect x="316" y="202" width="172" height="44" rx="8" fill="var(--svg-box-err)" stroke="var(--svg-stroke-muted)"/><text x="402" y="228" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--svg-text)">Traffic goes back by itself</text>
        <rect x="14" y="202" width="144" height="44" rx="22" fill="var(--svg-box-ok)" stroke="var(--svg-stroke)" stroke-width="1.8"/><text x="86" y="229" text-anchor="middle" font-size="13" font-weight="700" fill="var(--svg-text)">Published (OK)</text>
        <path d="M700,248 L700,260 L86,260 L86,248" stroke="var(--svg-stroke)" stroke-width="1.6" fill="none" marker-end="url(#arrf)"/><text x="230" y="256" font-size="10.5" font-weight="600" fill="var(--svg-stroke)">fine after watch</text>
      </svg>`,
      pt: `<svg viewBox="0 0 820 265" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI, Arial, sans-serif">
        <defs><marker id="arrfp" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="var(--svg-stroke)"/></marker></defs>
        <rect x="14" y="22" width="110" height="44" rx="8" fill="var(--svg-box-alt)" stroke="var(--svg-stroke)" stroke-width="1.5"/><text x="69" y="48" text-anchor="middle" font-size="12" font-weight="600" fill="var(--svg-text)">Pacote .zip</text>
        <line x1="124" y1="44" x2="158" y2="44" stroke="var(--svg-stroke)" stroke-width="1.6" marker-end="url(#arrfp)"/>
        <rect x="162" y="16" width="142" height="56" rx="8" fill="var(--svg-box-warn)" stroke="var(--svg-stroke)" stroke-width="1.5"/><text x="233" y="40" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--svg-text)">Pacote válido,</text><text x="233" y="57" text-anchor="middle" font-size="11" fill="var(--svg-sub)">RAM e disco OK?</text>
        <line x1="233" y1="72" x2="233" y2="122" stroke="var(--svg-stroke-muted)" stroke-width="1.5" marker-end="url(#arrfp)"/><text x="250" y="102" font-size="10.5" fill="var(--svg-sub)">não</text>
        <rect x="162" y="126" width="142" height="44" rx="8" fill="var(--svg-box-err)" stroke="var(--svg-stroke-muted)"/><text x="233" y="146" text-anchor="middle" font-size="11" font-weight="600" fill="var(--svg-text)">Recusado.</text><text x="233" y="161" text-anchor="middle" font-size="10.5" fill="var(--svg-sub)">Nada mudou</text>
        <line x1="304" y1="44" x2="342" y2="44" stroke="var(--svg-stroke)" stroke-width="1.6" marker-end="url(#arrfp)"/><text x="323" y="36" text-anchor="middle" font-size="10.5" fill="var(--svg-sub)">sim</text>
        <rect x="346" y="16" width="152" height="56" rx="8" fill="var(--svg-box)" stroke="var(--svg-stroke)" stroke-width="1.5"/><text x="422" y="40" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--svg-text)">Prepara lado inativo</text><text x="422" y="57" text-anchor="middle" font-size="11" fill="var(--svg-sub)">e confere cada arquivo</text>
        <line x1="498" y1="44" x2="532" y2="44" stroke="var(--svg-stroke)" stroke-width="1.6" marker-end="url(#arrfp)"/>
        <rect x="536" y="16" width="124" height="56" rx="8" fill="var(--svg-box-warn)" stroke="var(--svg-stroke)" stroke-width="1.5"/><text x="598" y="40" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--svg-text)">Saudável após</text><text x="598" y="57" text-anchor="middle" font-size="11" fill="var(--svg-sub)">iniciar?</text>
        <line x1="598" y1="72" x2="598" y2="122" stroke="var(--svg-stroke-muted)" stroke-width="1.5" marker-end="url(#arrfp)"/><text x="615" y="102" font-size="10.5" fill="var(--svg-sub)">não</text>
        <rect x="522" y="126" width="152" height="44" rx="8" fill="var(--svg-box-err)" stroke="var(--svg-stroke-muted)"/><text x="598" y="146" text-anchor="middle" font-size="11" font-weight="600" fill="var(--svg-text)">Recusado.</text><text x="598" y="161" text-anchor="middle" font-size="10" fill="var(--svg-sub)">Usuários seguem na anterior</text>
        <line x1="660" y1="44" x2="704" y2="44" stroke="var(--svg-stroke)" stroke-width="1.6" marker-end="url(#arrfp)"/><text x="682" y="36" text-anchor="middle" font-size="10.5" fill="var(--svg-sub)">sim</text>
        <rect x="708" y="22" width="96" height="44" rx="8" fill="var(--svg-box-alt)" stroke="var(--svg-stroke)" stroke-width="1.8"/><text x="756" y="48" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--svg-text)">Troca</text>
        <line x1="756" y1="66" x2="756" y2="196" stroke="var(--svg-stroke)" stroke-width="1.6" marker-end="url(#arrfp)"/>
        <rect x="592" y="200" width="212" height="48" rx="8" fill="var(--svg-box-warn)" stroke="var(--svg-stroke)" stroke-width="1.5"/><text x="698" y="221" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--svg-text)">Confirma + 10 min de vigilância</text><text x="698" y="238" text-anchor="middle" font-size="10.5" fill="var(--svg-sub)">2 falhas seguidas: retorno automático</text>
        <line x1="592" y1="224" x2="492" y2="224" stroke="var(--svg-stroke-muted)" stroke-width="1.5" marker-end="url(#arrfp)"/><text x="542" y="216" text-anchor="middle" font-size="10.5" fill="var(--svg-sub)">falha</text>
        <rect x="316" y="202" width="172" height="44" rx="8" fill="var(--svg-box-err)" stroke="var(--svg-stroke-muted)"/><text x="402" y="228" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--svg-text)">Tráfego volta sozinho</text>
        <rect x="14" y="202" width="144" height="44" rx="22" fill="var(--svg-box-ok)" stroke="var(--svg-stroke)" stroke-width="1.8"/><text x="86" y="229" text-anchor="middle" font-size="13" font-weight="700" fill="var(--svg-text)">Publicado (OK)</text>
        <path d="M698,248 L698,260 L86,260 L86,248" stroke="var(--svg-stroke)" stroke-width="1.6" fill="none" marker-end="url(#arrfp)"/><text x="235" y="256" font-size="10.5" font-weight="600" fill="var(--svg-stroke)">tudo certo na vigilância</text>
      </svg>`
    },
    install: {
      en: `<svg viewBox="0 0 800 110" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI, Arial, sans-serif">
        <defs><marker id="arri" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="var(--svg-stroke)"/></marker></defs>
        <rect x="12" y="14" width="150" height="52" rx="8" fill="var(--svg-box-ok)" stroke="var(--svg-stroke)"/><text x="87" y="37" text-anchor="middle" font-size="12.5" font-weight="600" fill="var(--svg-text)">1. Slots</text><text x="87" y="54" text-anchor="middle" font-size="11" fill="var(--svg-sub)">no impact</text>
        <line x1="162" y1="40" x2="202" y2="40" stroke="var(--svg-stroke)" stroke-width="1.6" marker-end="url(#arri)"/>
        <rect x="206" y="14" width="150" height="52" rx="8" fill="var(--svg-box-ok)" stroke="var(--svg-stroke)"/><text x="281" y="37" text-anchor="middle" font-size="12.5" font-weight="600" fill="var(--svg-text)">2. Selector</text><text x="281" y="54" text-anchor="middle" font-size="11" fill="var(--svg-sub)">no impact</text>
        <line x1="356" y1="40" x2="396" y2="40" stroke="var(--svg-stroke)" stroke-width="1.6" marker-end="url(#arri)"/>
        <rect x="400" y="14" width="176" height="52" rx="8" fill="var(--svg-box-alt)" stroke="var(--svg-stroke)"/><text x="488" y="37" text-anchor="middle" font-size="12" font-weight="600" fill="var(--svg-text)">Practice publishing</text><text x="488" y="54" text-anchor="middle" font-size="11" fill="var(--svg-sub)">and rolling back</text>
        <line x1="576" y1="40" x2="616" y2="40" stroke="var(--svg-stroke)" stroke-width="1.6" marker-end="url(#arri)"/>
        <rect x="620" y="14" width="166" height="52" rx="8" fill="var(--svg-box-warn)" stroke="var(--svg-stroke)" stroke-width="1.8"/><text x="703" y="37" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--svg-text)">3. Entry</text><text x="703" y="54" text-anchor="middle" font-size="11" fill="var(--svg-sub)">maintenance window</text>
        <path d="M703,66 L703,95 L488,95 L488,70" stroke="var(--svg-stroke-muted)" stroke-width="1.5" stroke-dasharray="5,4" fill="none" marker-end="url(#arri)"/><text x="595" y="90" text-anchor="middle" font-size="11" fill="var(--svg-sub)">-Undo</text>
      </svg>`,
      pt: `<svg viewBox="0 0 800 110" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI, Arial, sans-serif">
        <defs><marker id="arrip" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="var(--svg-stroke)"/></marker></defs>
        <rect x="12" y="14" width="150" height="52" rx="8" fill="var(--svg-box-ok)" stroke="var(--svg-stroke)"/><text x="87" y="37" text-anchor="middle" font-size="12.5" font-weight="600" fill="var(--svg-text)">1. Lados A e B</text><text x="87" y="54" text-anchor="middle" font-size="11" fill="var(--svg-sub)">sem impacto</text>
        <line x1="162" y1="40" x2="202" y2="40" stroke="var(--svg-stroke)" stroke-width="1.6" marker-end="url(#arrip)"/>
        <rect x="206" y="14" width="150" height="52" rx="8" fill="var(--svg-box-ok)" stroke="var(--svg-stroke)"/><text x="281" y="37" text-anchor="middle" font-size="12.5" font-weight="600" fill="var(--svg-text)">2. Seletor</text><text x="281" y="54" text-anchor="middle" font-size="11" fill="var(--svg-sub)">sem impacto</text>
        <line x1="356" y1="40" x2="396" y2="40" stroke="var(--svg-stroke)" stroke-width="1.6" marker-end="url(#arrip)"/>
        <rect x="400" y="14" width="176" height="52" rx="8" fill="var(--svg-box-alt)" stroke="var(--svg-stroke)"/><text x="488" y="37" text-anchor="middle" font-size="12" font-weight="600" fill="var(--svg-text)">Praticar publicação</text><text x="488" y="54" text-anchor="middle" font-size="11" fill="var(--svg-sub)">e reversão</text>
        <line x1="576" y1="40" x2="616" y2="40" stroke="var(--svg-stroke)" stroke-width="1.6" marker-end="url(#arrip)"/>
        <rect x="620" y="14" width="166" height="52" rx="8" fill="var(--svg-box-warn)" stroke="var(--svg-stroke)" stroke-width="1.8"/><text x="703" y="37" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--svg-text)">3. Entrada</text><text x="703" y="54" text-anchor="middle" font-size="11" fill="var(--svg-sub)">janela de manutenção</text>
        <path d="M703,66 L703,95 L488,95 L488,70" stroke="var(--svg-stroke-muted)" stroke-width="1.5" stroke-dasharray="5,4" fill="none" marker-end="url(#arrip)"/><text x="595" y="90" text-anchor="middle" font-size="11" fill="var(--svg-sub)">-Undo (desfazer)</text>
      </svg>`
    },
    expand: {
      en: `<svg viewBox="0 0 800 84" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI, Arial, sans-serif">
        <defs><marker id="arre" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="var(--svg-stroke)"/></marker></defs>
        <rect x="10" y="14" width="170" height="56" rx="8" fill="var(--svg-box-alt)" stroke="var(--svg-stroke)"/><text x="95" y="37" text-anchor="middle" font-size="12.5" font-weight="600" fill="var(--svg-text)">1. Expand</text><text x="95" y="55" text-anchor="middle" font-size="11" fill="var(--svg-sub)">add without breaking</text>
        <line x1="180" y1="42" x2="210" y2="42" stroke="var(--svg-stroke)" stroke-width="1.6" marker-end="url(#arre)"/>
        <rect x="214" y="14" width="170" height="56" rx="8" fill="var(--svg-box-ok)" stroke="var(--svg-stroke)"/><text x="299" y="37" text-anchor="middle" font-size="12.5" font-weight="600" fill="var(--svg-text)">2. Publish</text><text x="299" y="55" text-anchor="middle" font-size="11" fill="var(--svg-sub)">code that uses it</text>
        <line x1="384" y1="42" x2="414" y2="42" stroke="var(--svg-stroke)" stroke-width="1.6" marker-end="url(#arre)"/>
        <rect x="418" y="14" width="170" height="56" rx="8" fill="var(--svg-box)" stroke="var(--svg-stroke)"/><text x="503" y="37" text-anchor="middle" font-size="12.5" font-weight="600" fill="var(--svg-text)">3. Fill in</text><text x="503" y="55" text-anchor="middle" font-size="11" fill="var(--svg-sub)">in small batches</text>
        <line x1="588" y1="42" x2="618" y2="42" stroke="var(--svg-stroke)" stroke-width="1.6" marker-end="url(#arre)"/>
        <rect x="622" y="14" width="168" height="56" rx="8" fill="var(--svg-box-warn)" stroke="var(--svg-stroke)"/><text x="706" y="37" text-anchor="middle" font-size="12.5" font-weight="600" fill="var(--svg-text)">4. Contract</text><text x="706" y="55" text-anchor="middle" font-size="11" fill="var(--svg-sub)">in a later publication</text>
      </svg>`,
      pt: `<svg viewBox="0 0 800 84" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI, Arial, sans-serif">
        <defs><marker id="arrep" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="var(--svg-stroke)"/></marker></defs>
        <rect x="10" y="14" width="170" height="56" rx="8" fill="var(--svg-box-alt)" stroke="var(--svg-stroke)"/><text x="95" y="37" text-anchor="middle" font-size="12.5" font-weight="600" fill="var(--svg-text)">1. Expandir</text><text x="95" y="55" text-anchor="middle" font-size="11" fill="var(--svg-sub)">adicionar sem quebrar</text>
        <line x1="180" y1="42" x2="210" y2="42" stroke="var(--svg-stroke)" stroke-width="1.6" marker-end="url(#arrep)"/>
        <rect x="214" y="14" width="170" height="56" rx="8" fill="var(--svg-box-ok)" stroke="var(--svg-stroke)"/><text x="299" y="37" text-anchor="middle" font-size="12.5" font-weight="600" fill="var(--svg-text)">2. Publicar</text><text x="299" y="55" text-anchor="middle" font-size="11" fill="var(--svg-sub)">código que já usa</text>
        <line x1="384" y1="42" x2="414" y2="42" stroke="var(--svg-stroke)" stroke-width="1.6" marker-end="url(#arrep)"/>
        <rect x="418" y="14" width="170" height="56" rx="8" fill="var(--svg-box)" stroke="var(--svg-stroke)"/><text x="503" y="37" text-anchor="middle" font-size="12.5" font-weight="600" fill="var(--svg-text)">3. Preencher</text><text x="503" y="55" text-anchor="middle" font-size="11" fill="var(--svg-sub)">em pequenos lotes</text>
        <line x1="588" y1="42" x2="618" y2="42" stroke="var(--svg-stroke)" stroke-width="1.6" marker-end="url(#arrep)"/>
        <rect x="622" y="14" width="168" height="56" rx="8" fill="var(--svg-box-warn)" stroke="var(--svg-stroke)"/><text x="706" y="37" text-anchor="middle" font-size="12.5" font-weight="600" fill="var(--svg-text)">4. Contrair</text><text x="706" y="55" text-anchor="middle" font-size="11" fill="var(--svg-sub)">em publicação posterior</text>
      </svg>`
    }
  };

  const LINK_MAP = {
    'README.md': 'readme', 'README.pt-BR.md': 'readme',
    '01-how-it-works.md': '01', '01-como-funciona.md': '01',
    '02-local-lab.md': '02', '02-laboratorio-local.md': '02',
    '03-prepare-your-application.md': '03', '03-prepare-sua-aplicacao.md': '03',
    '04-installation.md': '04', '04-instalacao.md': '04',
    '05-publish-and-roll-back.md': '05', '05-publicar-e-reverter.md': '05',
    '06-jobs-and-database.md': '06', '06-tarefas-e-banco.md': '06',
    '07-security.md': '07', '07-seguranca.md': '07',
    '08-troubleshooting.md': '08', '08-solucao-de-problemas.md': '08',
    '09-checklists.md': '09', '09-listas-de-verificacao.md': '09',
    'CONTRIBUTING.md': 'contributing', 'CONTRIBUTING.pt-BR.md': 'contributing'
  };

  let lang = detectInitialLang();
  let view = 'home';
  let currentDoc = '01';
  let simBusy = false;
  let simBrokenMode = false;
  let simState = { active: 'A', verA: 'v1.4', verB: 'v1.4', nextMinor: 5, rollbackReady: false };

  function detectInitialLang() {
    const params = new URLSearchParams(location.search);
    const paramLang = (params.get('lang') || '').toLowerCase();
    if (paramLang === 'pt' || paramLang === 'pt-br') return 'pt';
    if (paramLang === 'en') return 'en';
    try {
      const saved = localStorage.getItem('iisbg-lang');
      if (saved === 'en' || saved === 'pt') return saved;
    } catch {}
    const browserLangs = Array.isArray(navigator.languages) && navigator.languages.length
      ? navigator.languages
      : [navigator.language || ''];
    for (const code of browserLangs) {
      const norm = String(code || '').toLowerCase();
      if (norm.startsWith('pt')) return 'pt';
      if (norm.startsWith('en')) return 'en';
    }
    return 'en';
  }

  function esc(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function formatInline(text) {
    const spans = [];
    let s = text.replace(/`([^`]+)`/g, (_, c) => {
      spans.push('<code>' + esc(c) + '</code>');
      return '\x00C' + (spans.length - 1) + '\x00';
    });
    s = esc(s);
    s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => {
      if (/^https?:\/\//i.test(href)) return `<a href="${href}" target="_blank" rel="noopener">${label}</a>`;
      const base = href.split('#')[0].split('/').pop();
      if (href.includes('README.md')) return `<a href="#docs/en/readme" data-goto-lang="en" data-goto-doc="readme">${label}</a>`;
      if (href.includes('README.pt-BR.md')) return `<a href="#docs/pt/readme" data-goto-lang="pt" data-goto-doc="readme">${label}</a>`;
      if (LINK_MAP[base]) {
        const targetLang = href.includes('pt-BR/') ? 'pt' : href.startsWith('../0') ? 'en' : lang;
        return `<a href="#docs/${targetLang}/${LINK_MAP[base]}" data-goto-lang="${targetLang}" data-goto-doc="${LINK_MAP[base]}">${label}</a>`;
      }
      if (/\.(cs|sql|json|config|ps1|js)$/i.test(base)) {
        return `<a href="#samples" data-goto-view="samples">${label}</a>`;
      }
      return `<a href="${REPO_URL}/blob/main/${href.replace(/^(\.\.\/)+/, '')}" target="_blank" rel="noopener">${label}</a>`;
    });
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    s = s.replace(/\x00C(\d+)\x00/g, (_, idx) => spans[Number(idx)]);
    return s;
  }

  function renderMarkdown(md) {
    const lines = md.replace(/\r\n/g, '\n').split('\n');
    const out = [];
    let i = 0;
    let codeIdx = 0;
    const t = UI[lang];

    while (i < lines.length) {
      const line = lines[i];
      if (line.trim() === '' || /^---+$/.test(line.trim())) { i++; continue; }

      const diag = line.trim().match(/^\{\{DIAGRAM:(\w+)\}\}$/);
      if (diag) {
        const d = DIAGRAMS[diag[1]];
        out.push('<div class="diagram-box">' + (d ? d[lang] : '') + '</div>');
        i++; continue;
      }

      const fence = line.match(/^```(\S*)/);
      if (fence) {
        const l = fence[1] || 'text';
        const buf = [];
        i++;
        while (i < lines.length && !lines[i].startsWith('```')) { buf.push(lines[i]); i++; }
        i++;
        const id = 'cb-' + (++codeIdx);
        out.push(`<div class="code-wrap"><div class="code-head"><span>${esc(l)}</span><button type="button" class="copy-btn" data-copy="${id}">${t.copy}</button></div><pre><code id="${id}">${esc(buf.join('\n'))}</code></pre></div>`);
        continue;
      }

      const h = line.match(/^(#{1,3})\s+(.*)$/);
      if (h) { out.push(`<h${h[1].length}>${formatInline(h[2])}</h${h[1].length}>`); i++; continue; }

      if (line.startsWith('>')) {
        const q = [];
        while (i < lines.length && lines[i].startsWith('>')) { q.push(lines[i].replace(/^>\s?/, '')); i++; }
        out.push('<blockquote><p>' + formatInline(q.join(' ')) + '</p></blockquote>');
        continue;
      }

      if (line.includes('|') && i + 1 < lines.length && /^\s*\|?\s*:?-{3,}/.test(lines[i + 1])) {
        const parse = r => r.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
        const headers = parse(line);
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].includes('|') && lines[i].trim() !== '') { rows.push(parse(lines[i])); i++; }
        out.push('<div class="table-wrap"><table><thead><tr>' + headers.map(c => '<th>' + formatInline(c) + '</th>').join('') + '</tr></thead><tbody>' +
          rows.map(r => '<tr>' + r.map(c => '<td>' + formatInline(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>');
        continue;
      }

      if (/^\s*[-*]\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
          const raw = lines[i].replace(/^\s*[-*]\s+/, '');
          const task = raw.match(/^\[( |x)\]\s+(.*)$/i);
          if (task) {
            items.push(`<li class="task-item"><input type="checkbox"${task[1].toLowerCase() === 'x' ? ' checked' : ''}><span>${formatInline(task[2])}</span></li>`);
          } else {
            items.push('<li>' + formatInline(raw) + '</li>');
          }
          i++;
        }
        out.push('<ul>' + items.join('') + '</ul>');
        continue;
      }

      if (/^\s*\d+\.\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          items.push('<li>' + formatInline(lines[i].replace(/^\s*\d+\.\s+/, '')) + '</li>');
          i++;
        }
        out.push('<ol>' + items.join('') + '</ol>');
        continue;
      }

      const para = [];
      while (i < lines.length && lines[i].trim() !== '' && !/^(#{1,3}\s|```|>|\s*[-*]\s|\s*\d+\.\s|\{\{|---)/.test(lines[i])) {
        if (lines[i].includes('|') && i + 1 < lines.length && /^\s*\|?\s*:?-{3,}/.test(lines[i + 1])) break;
        para.push(lines[i]);
        i++;
      }
      out.push('<p>' + formatInline(para.join(' ')) + '</p>');
    }
    return out.join('\n');
  }

  function wireCopy(root) {
    root.querySelectorAll('button[data-copy]').forEach(btn => {
      btn.addEventListener('click', () => {
        const el = document.getElementById(btn.dataset.copy);
        if (!el || !navigator.clipboard) return;
        navigator.clipboard.writeText(el.textContent).then(() => {
          btn.textContent = UI[lang].copied;
          setTimeout(() => { btn.textContent = UI[lang].copy; }, 1400);
        }).catch(() => {});
      });
    });
  }

  function renderHome() {
    const t = UI[lang];
    document.getElementById('hero-title').textContent = t.heroTitle;
    document.getElementById('hero-sub').textContent = t.heroSub;
    document.getElementById('cta-guide').textContent = t.ctaGuide;

    document.getElementById('sim-title').textContent = t.simTitle;
    document.getElementById('sim-entry-name').textContent = t.simEntry;
    document.getElementById('sim-sel-name').textContent = t.simSel;
    document.getElementById('sim-mode-healthy').textContent = t.simModeHealthy;
    document.getElementById('sim-mode-broken').textContent = t.simModeBroken;
    document.getElementById('sim-publish').textContent = t.simPub;
    document.getElementById('sim-rollback').textContent = t.simRoll;

    document.getElementById('pillars-title').textContent = t.pillarsTitle;
    document.getElementById('pillars-sub').textContent = t.pillarsSub;
    document.getElementById('pillars-grid').innerHTML = t.pillars.map(p =>
      `<div class="pillar-item"><h3>${esc(p[0])}</h3><p>${esc(p[1])}</p></div>`
    ).join('');

    document.getElementById('demo-title').textContent = t.demoTitle;
    document.getElementById('demo-sub').textContent = t.demoSub;
    document.getElementById('demo-out-label').textContent = t.demoOutLabel;
    document.getElementById('copy-demo').textContent = t.copy;
    document.getElementById('open-lab-btn').textContent = t.openLab;

    document.getElementById('chapters-title').textContent = t.chaptersTitle;
    document.getElementById('chapters-sub').textContent = t.chaptersSub;
    const grid = document.getElementById('chapters-grid');
    grid.innerHTML = CONTENT.docs.filter(d => d.group === 'guide').map(d => {
      const title = lang === 'pt' ? d.titlePt : d.titleEn;
      const desc = t.chapterDescs[d.id] || '';
      return `<button type="button" class="chapter-row" data-open-doc="${d.id}"><span class="chapter-idx">${esc(d.tag)}</span><span class="chapter-body"><strong>${esc(title)}</strong><span>${esc(desc)}</span></span></button>`;
    }).join('');
    grid.querySelectorAll('[data-open-doc]').forEach(btn => {
      btn.addEventListener('click', () => openDoc(btn.dataset.openDoc));
    });
    updateSimUI();
  }

  function updateSimUI(customLog, tone = 'info') {
    const isPt = lang === 'pt';
    const isB = simState.active === 'B';
    const activeVer = isB ? simState.verB : simState.verA;
    const nextVerLabel = 'v1.' + simState.nextMinor;
    const slotA = document.getElementById('sim-slot-a');
    const slotB = document.getElementById('sim-slot-b');
    slotA.className = 'sim-slot' + (!isB ? ' active' : '');
    slotB.className = 'sim-slot' + (isB ? ' active' : '');
    const fork = document.getElementById('sim-fork');
    if (fork) fork.setAttribute('data-active', simState.active);
    document.getElementById('sim-publish').textContent = `${UI[lang].simPub} (${nextVerLabel})`;
    document.getElementById('sim-slot-a-name').textContent = isPt ? 'Lado A' : 'Slot A';
    document.getElementById('sim-slot-b-name').textContent = isPt ? 'Lado B' : 'Slot B';
    document.getElementById('sim-ver-a').textContent = simState.verA;
    document.getElementById('sim-ver-b').textContent = simState.verB;
    document.getElementById('sim-state-a').textContent = !isB ? (isPt ? 'Atendendo tráfego ativo' : 'Serving live traffic') : (isPt ? 'Pronto para reversão' : 'Ready for rollback');
    document.getElementById('sim-state-b').textContent = isB ? (isPt ? 'Atendendo tráfego ativo' : 'Serving live traffic') : (isPt ? 'Em espera, pronto' : 'Standby, ready');
    document.getElementById('sim-bar-a').style.width = !isB ? '100%' : '0%';
    document.getElementById('sim-bar-b').style.width = isB ? '100%' : '0%';
    document.getElementById('sim-marker').textContent = 'state/active-B: ' + (isB ? (isPt ? 'presente' : 'present') : (isPt ? 'ausente' : 'absent'));
    document.getElementById('sim-live-label').textContent = (isPt ? 'Lado ' : 'Slot ') + simState.active + (isPt ? ' ativo · ' : ' active · ') + activeVer;
    document.getElementById('sim-rollback').disabled = simBusy || !simState.rollbackReady;
    document.getElementById('sim-publish').disabled = simBusy;
    const logEl = document.getElementById('sim-log');
    logEl.dataset.tone = tone;
    logEl.textContent = customLog || (isPt
      ? `O tráfego está no Lado ${simState.active} (${activeVer}). Escolha o cenário e clique em publicar para acompanhar a troca.`
      : `Traffic is on Slot ${simState.active} (${activeVer}). Choose a release mode and publish to watch the switch.`);
  }

  function setSimMode(broken) {
    simBrokenMode = broken;
    const okBtn = document.getElementById('sim-mode-healthy');
    const badBtn = document.getElementById('sim-mode-broken');
    okBtn.classList.toggle('active', !broken);
    okBtn.setAttribute('aria-checked', String(!broken));
    badBtn.classList.toggle('active', broken);
    badBtn.setAttribute('aria-checked', String(broken));
  }

  function runSimPublish(broken) {
    if (simBusy) return;
    simBusy = true;
    const isPt = lang === 'pt';
    const target = simState.active === 'A' ? 'B' : 'A';
    const nextVer = 'v1.' + simState.nextMinor + (broken ? '-bad' : '');
    const slotEl = document.getElementById(target === 'A' ? 'sim-slot-a' : 'sim-slot-b');
    const stateEl = document.getElementById(target === 'A' ? 'sim-state-a' : 'sim-state-b');
    const barEl = document.getElementById(target === 'A' ? 'sim-bar-a' : 'sim-bar-b');
    const verEl = document.getElementById(target === 'A' ? 'sim-ver-a' : 'sim-ver-b');
    const logEl = document.getElementById('sim-log');

    document.getElementById('sim-publish').disabled = true;
    document.getElementById('sim-rollback').disabled = true;

    slotEl.className = 'sim-slot warming';
    verEl.textContent = nextVer;
    stateEl.textContent = isPt ? 'Copiando arquivos e aquecendo /warmup…' : 'Copying files & warming up /warmup…';
    barEl.style.width = '55%';
    logEl.dataset.tone = 'warn';
    logEl.textContent = isPt
      ? `Preparando Lado ${target} (${nextVer}) sem interromper quem está no Lado ${simState.active}…`
      : `Preparing Slot ${target} (${nextVer}) while visitors stay undisturbed on Slot ${simState.active}…`;

    setTimeout(() => {
      if (broken) {
        slotEl.className = 'sim-slot broken';
        stateEl.textContent = isPt ? 'Falha em /warmup (HTTP 503) · Recusado' : 'Health check failed (HTTP 503) · Refused';
        barEl.style.width = '100%';
        simState.rollbackReady = false;
        if (target === 'A') simState.verA = nextVer; else simState.verB = nextVer;
        simBusy = false;
        logEl.dataset.tone = 'err';
        logEl.textContent = isPt
          ? `Publicação recusada antes da troca! Nenhum usuário saiu do Lado ${simState.active}.`
          : `Release refused before switching! Zero users ever left Slot ${simState.active}.`;
        document.getElementById('sim-publish').disabled = false;
        document.getElementById('sim-rollback').disabled = true;
        return;
      }
      if (target === 'A') simState.verA = nextVer; else simState.verB = nextVer;
      simState.active = target;
      simState.nextMinor += 1;
      simState.rollbackReady = true;
      simBusy = false;
      updateSimUI(isPt
        ? `Troca instantânea concluída para o Lado ${target} (${nextVer}). Requisições antigas terminaram no outro lado sem erros.`
        : `Instant switch complete to Slot ${target} (${nextVer}). In-flight requests finished safely on the previous slot.`, 'ok');
    }, 950);
  }

  function runSimRollback() {
    if (simBusy || !simState.rollbackReady) return;
    const isPt = lang === 'pt';
    simState.active = simState.active === 'A' ? 'B' : 'A';
    const ver = simState.active === 'A' ? simState.verA : simState.verB;
    updateSimUI(isPt
      ? `Reversão concluída em menos de 1 segundo: tráfego de volta ao Lado ${simState.active} (${ver}).`
      : `Rollback finished in under 1 second: traffic is back on Slot ${simState.active} (${ver}).`, 'ok');
  }

  function renderDocs() {
    const t = UI[lang];
    document.getElementById('docs-search').placeholder = t.searchPh;
    document.getElementById('grp-overview').textContent = t.grpOverview;
    document.getElementById('grp-guide').textContent = t.grpGuide;
    document.getElementById('grp-extra').textContent = t.grpExtra;

    const groups = { overview: document.getElementById('nav-overview'), guide: document.getElementById('nav-guide'), extra: document.getElementById('nav-extra') };
    Object.values(groups).forEach(el => { el.innerHTML = ''; });
    CONTENT.docs.forEach(d => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'side-btn' + (d.id === currentDoc ? ' active' : '');
      btn.innerHTML = `<span>${esc(lang === 'pt' ? d.titlePt : d.titleEn)}</span>${d.tag ? `<span class="side-tag">${esc(d.tag)}</span>` : ''}`;
      btn.addEventListener('click', () => openDoc(d.id));
      groups[d.group].appendChild(btn);
    });

    const doc = CONTENT.docs.find(d => d.id === currentDoc) || CONTENT.docs[0];
    if (!doc) return;
    const file = lang === 'pt' ? doc.filePt : doc.fileEn;
    document.getElementById('doc-filepath').innerHTML = `<code>${esc(file)}</code>`;
    const gh = document.getElementById('doc-github-link');
    gh.textContent = t.viewSource;
    gh.href = `${REPO_URL}/blob/main/${file}`;

    const contentEl = document.getElementById('doc-content');
    contentEl.innerHTML = renderMarkdown(lang === 'pt' ? doc.pt : doc.en);
    wireCopy(contentEl);
    contentEl.querySelectorAll('a[data-goto-doc]').forEach(a => {
      a.addEventListener('click', ev => {
        ev.preventDefault();
        if (a.dataset.gotoLang) setLang(a.dataset.gotoLang, false);
        openDoc(a.dataset.gotoDoc);
      });
    });
    contentEl.querySelectorAll('a[data-goto-view]').forEach(a => {
      a.addEventListener('click', ev => { ev.preventDefault(); setView(a.dataset.gotoView); });
    });

    const idx = CONTENT.docs.findIndex(d => d.id === doc.id);
    const pager = document.getElementById('doc-pager');
    pager.innerHTML = '';
    const left = document.createElement('div');
    const right = document.createElement('div');
    if (idx > 0) {
      const prev = CONTENT.docs[idx - 1];
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'btn sm';
      b.textContent = '← ' + (lang === 'pt' ? prev.titlePt : prev.titleEn);
      b.addEventListener('click', () => openDoc(prev.id));
      left.appendChild(b);
    }
    if (idx < CONTENT.docs.length - 1) {
      const next = CONTENT.docs[idx + 1];
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'btn sm';
      b.textContent = (lang === 'pt' ? next.titlePt : next.titleEn) + ' →';
      b.addEventListener('click', () => openDoc(next.id));
      right.appendChild(b);
    }
    pager.append(left, right);
  }

  function renderSamples() {
    const t = UI[lang];
    document.getElementById('samples-title').textContent = t.samplesTitle;
    document.getElementById('samples-sub').textContent = t.samplesSub;
    const list = document.getElementById('samples-list');
    list.innerHTML = CONTENT.samples.map((s, idx) => {
      const cid = 'sample-' + idx;
      return `<div class="sample-block">
        <h3>${esc(lang === 'pt' ? s.titlePt : s.titleEn)}</h3>
        <div class="sample-path">${esc(s.path)} · <a href="${REPO_URL}/blob/main/${s.path}" target="_blank" rel="noopener">GitHub ↗</a></div>
        <div class="code-wrap">
          <div class="code-head"><span>${esc(s.lang)}</span><button type="button" class="copy-btn" data-copy="${cid}">${t.copy}</button></div>
          <pre><code id="${cid}">${esc(s.code)}</code></pre>
        </div>
      </div>`;
    }).join('');
    wireCopy(list);
  }

  function renderSearch(query) {
    const resEl = document.getElementById('search-results');
    const q = query.trim().toLowerCase();
    if (!q) { resEl.classList.add('hidden'); resEl.innerHTML = ''; return; }
    const hits = [];
    for (const d of CONTENT.docs) {
      const text = lang === 'pt' ? d.pt : d.en;
      const pos = text.toLowerCase().indexOf(q);
      if (pos >= 0) {
        const start = Math.max(0, pos - 40);
        const snippet = text.slice(start, pos + 90).replace(/\s+/g, ' ').trim();
        hits.push({ id: d.id, title: lang === 'pt' ? d.titlePt : d.titleEn, snippet });
      }
    }
    resEl.classList.remove('hidden');
    if (hits.length === 0) {
      resEl.innerHTML = `<div class="search-hit">${esc(UI[lang].noHits)}</div>`;
      return;
    }
    resEl.innerHTML = hits.map(h => `<button type="button" class="search-hit" data-hit="${h.id}"><strong>${esc(h.title)}</strong><span>…${esc(h.snippet)}…</span></button>`).join('');
    resEl.querySelectorAll('[data-hit]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById('docs-search').value = '';
        renderSearch('');
        openDoc(btn.dataset.hit);
      });
    });
  }

  function renderAll() {
    const t = UI[lang];
    document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
    document.title = t.pageTitle;
    document.getElementById('brand-name').textContent = t.brandName;
    document.getElementById('footer-brand').textContent = t.brandName;
    document.getElementById('tab-home').textContent = t.navHome;
    document.getElementById('tab-docs').textContent = t.navDocs;
    document.getElementById('tab-samples').textContent = t.navSamples;
    document.getElementById('footer-note').textContent = t.footerNote;
    const themeBtn = document.getElementById('theme-toggle');
    themeBtn.title = t.toggleTheme;
    themeBtn.setAttribute('aria-label', t.toggleTheme);
    document.getElementById('lang-en').classList.toggle('active', lang === 'en');
    document.getElementById('lang-pt').classList.toggle('active', lang === 'pt');

    document.getElementById('view-home').classList.toggle('hidden', view !== 'home');
    document.getElementById('view-docs').classList.toggle('hidden', view !== 'docs');
    document.getElementById('view-samples').classList.toggle('hidden', view !== 'samples');
    document.body.classList.toggle('docs-open', view !== 'home');
    document.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === view));

    renderHome();
    if (view === 'docs') renderDocs();
    if (view === 'samples') renderSamples();
  }

  function setLang(next, updateHash = true) {
    lang = next === 'pt' ? 'pt' : 'en';
    try { localStorage.setItem('iisbg-lang', lang); } catch {}
    if (updateHash && view === 'docs') history.replaceState(null, '', `#docs/${lang}/${currentDoc}`);
    renderAll();
  }

  function setView(next) {
    view = next;
    history.replaceState(null, '', next === 'docs' ? `#docs/${lang}/${currentDoc}` : `#${next}`);
    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openDoc(id) {
    currentDoc = id;
    view = 'docs';
    history.replaceState(null, '', `#docs/${lang}/${id}`);
    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function applyHash() {
    const h = location.hash.replace(/^#/, '');
    if (h.startsWith('docs/')) {
      const parts = h.split('/');
      if (parts[1] === 'en' || parts[1] === 'pt') lang = parts[1];
      if (parts[2] && CONTENT.docs.some(d => d.id === parts[2])) currentDoc = parts[2];
      view = 'docs';
    } else if (h === 'samples') {
      view = 'samples';
    } else if (h === 'docs') {
      view = 'docs';
    } else {
      view = 'home';
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    try {
      const savedTheme = localStorage.getItem('iisbg-theme');
      const prefersDark = matchMedia('(prefers-color-scheme: dark)').matches;
      document.documentElement.setAttribute('data-theme', savedTheme || (prefersDark ? 'dark' : 'light'));
    } catch {}

    applyHash();
    document.getElementById('brand-link').addEventListener('click', ev => { ev.preventDefault(); setView('home'); });
    document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
    document.getElementById('lang-en').addEventListener('click', () => setLang('en'));
    document.getElementById('lang-pt').addEventListener('click', () => setLang('pt'));
    document.getElementById('theme-toggle').addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem('iisbg-theme', next); } catch {}
    });

    const nav = document.getElementById('navbar');
    const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    document.getElementById('cta-guide').addEventListener('click', () => openDoc('01'));
    document.getElementById('open-lab-btn').addEventListener('click', () => openDoc('02'));
    document.getElementById('copy-demo').addEventListener('click', () => {
      if (!navigator.clipboard) return;
      navigator.clipboard.writeText(document.getElementById('demo-cmd').textContent).then(() => {
        const b = document.getElementById('copy-demo');
        b.textContent = UI[lang].copied;
        setTimeout(() => { b.textContent = UI[lang].copy; }, 1400);
      }).catch(() => {});
    });

    document.getElementById('sim-mode-healthy').addEventListener('click', () => setSimMode(false));
    document.getElementById('sim-mode-broken').addEventListener('click', () => setSimMode(true));
    document.getElementById('sim-publish').addEventListener('click', () => runSimPublish(simBrokenMode));
    document.getElementById('sim-rollback').addEventListener('click', runSimRollback);
    document.getElementById('docs-search').addEventListener('input', ev => renderSearch(ev.target.value));
    window.addEventListener('hashchange', () => { applyHash(); renderAll(); });

    renderAll();
  });
})();
