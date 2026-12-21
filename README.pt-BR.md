<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="assets/banner-light.svg">
    <img alt="Publicação Blue/Green em um Único Servidor IIS" src="assets/banner-light.svg" width="100%">
  </picture>

  <p>
    <a href="https://taianrj.github.io/iis-blue-green-deployment/?lang=pt"><img src="https://img.shields.io/badge/Guia_Interativo-GitHub_Pages-0969da?style=for-the-badge&logo=githubpages&logoColor=white" alt="Guia Interativo no GitHub Pages"></a>
    <a href="https://github.com/taianrj/iis-blue-green-deployment/actions/workflows/tests.yml"><img src="https://img.shields.io/github/actions/workflow/status/taianrj/iis-blue-green-deployment/tests.yml?branch=main&style=for-the-badge&label=Testes" alt="Testes"></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/Licen%C3%A7a-MIT-1a7f37?style=for-the-badge" alt="Licença MIT"></a>
    <img src="https://img.shields.io/badge/IIS-Windows_Server-59636e?style=for-the-badge" alt="IIS em Windows Server">
  </p>

  <p>
    <a href="README.md">English</a> · <strong>Português (Brasil)</strong> · <a href="https://taianrj.github.io/iis-blue-green-deployment/?lang=pt">Site Interativo e Simulador</a>
  </p>
</div>

# Publicação Blue/Green em um Único Servidor IIS

Publique novas versões de uma aplicação ASP.NET no IIS durante o horário comercial sem derrubar os usuários conectados, valide a compilação real antes que qualquer pessoa a veja e reverta em segundos se algo sair errado. Tudo no **mesmo Windows Server**, sem **segundo servidor, sem balanceador pago e sem contêineres**.

## Como a arquitetura funciona em 30 segundos

Em vez de sobrescrever arquivos diretamente sobre um site IIS em produção (o que reinicia o pool de aplicação, trava requisições abertas e mistura arquivos antigos e novos durante a cópia), você mantém **duas cópias isoladas** da aplicação lado a lado no mesmo servidor: **Lado A** e **Lado B**.

- Seu site público atual no IIS vira uma **Entrada fixa** e enxuta, mantendo domínio, vínculos e certificado TLS intactos.
- Um proxy local leve (**Caddy**, escutando apenas em `127.0.0.1`) verifica um único arquivo marcador em cada requisição para decidir se o tráfego vai para o Lado A ou para o Lado B.
- Enquanto um lado atende os usuários, o outro é atualizado, conferido por hash e aquecido. Quando comprova estar saudável, a troca de um único arquivo direciona as novas requisições para ele na hora, enquanto requisições já em andamento terminam com segurança no lado anterior.

```mermaid
flowchart LR
    U([Visitantes]) -->|HTTPS| E[Entrada fixa<br/>site IIS + certificado TLS]
    E -->|HTTP local| S{Seletor<br/>Caddy em 127.0.0.1}
    S -->|tráfego ativo| A[Lado A<br/>versão 1.4]
    S -.->|atualizado e aquecido| B[Lado B<br/>versão 1.5]
    A & B --> D[(Banco e<br/>arquivos compartilhados)]
    J[Executor de tarefas<br/>pool dedicado] --> D
```

> **Origem:** Este projeto nasceu da operação diária de um sistema corporativo em ASP.NET em produção. Todos os scripts foram reescritos do zero para serem limpos e genéricos, e o guia documenta as armadilhas reais (IIS, URL Rewrite, ARR, tarefas em segundo plano, compatibilidade de banco e surpresas do PowerShell 5.1) que gostaríamos de ter conhecido desde o primeiro dia.

---

## Teste em dois minutos (sem alterar nada na sua máquina)

Requer [Node.js 22 ou superior](https://nodejs.org). Nada é instalado nem modificado no seu computador:

```powershell
git clone https://github.com/taianrj/iis-blue-green-deployment.git
cd iis-blue-green-deployment
node demo/demo.js
```

Saída esperada:

```text
Version A is live. Version B is being warmed up.
  A long request started on A and 20 visitors are browsing.
  Traffic moved to B. The long request is still open on A.
  The long request finished on A, where it started.
  Rollback: traffic is on A again.
  B was published with a defect. The check failed and traffic returned to A.
  A new attempt with the same defect was refused before the switch.
OK. 200 requests during the switches, and none of them failed.
```

Quer testar os **scripts PowerShell de verdade**? Siga para o [Laboratório local](docs/pt-BR/02-laboratorio-local.md) e rode IIS Express e Caddy no seu próprio computador, sem permissão de administrador.

---

## Essa abordagem serve para a sua equipe?

| Ajuda muito quando | Procure outra solução quando |
| :--- | :--- |
| Você hospeda ASP.NET Framework (ou ASP.NET Core) no IIS em um único Windows Server | O sistema precisa sobreviver a falha de hardware ou sistema operacional (isso exige outra máquina) |
| Sobrescrever arquivos na publicação faz usuários esperarem ou perderem trabalho em andamento | O servidor não tem memória RAM livre suficiente para manter duas cópias aquecidas |
| Você quer publicar sem indisponibilidade e sem adicionar custos extras de nuvem ou licença | Você já usa contêineres, Kubernetes ou slots de publicação em nuvem |
| Você quer aquecer e validar a versão real em produção antes de virar o tráfego | Toda entrega exige mudanças destrutivas no banco que a versão anterior não suporta |

- **O que custa:** memória RAM e disco para duas cópias da aplicação, além da disciplina de manter alterações de banco compatíveis com duas versões ao mesmo tempo. IIS, URL Rewrite, ARR e Caddy não adicionam **nenhum custo de licença** em um Windows Server já existente.
- **O que não promete:** 100% de disponibilidade. A publicação deixa de interromper quem está navegando, mas uma queda do servidor, um reinício do Windows ou uma migração incompatível de banco continuam causando interrupção.

---

## Guia passo a passo

Na primeira vez, leia os capítulos na ordem. Cada capítulo é curto, prático e focado em uma decisão ou tarefa específica:

1. [Como funciona](docs/pt-BR/01-como-funciona.md): todas as peças, o caminho completo de uma requisição e por que atalhos mais simples falham.
2. [Laboratório local](docs/pt-BR/02-laboratorio-local.md): publique, reverta e simule falhas com segurança no seu computador.
3. [Prepare sua aplicação](docs/pt-BR/03-prepare-sua-aplicacao.md): chaves de autenticação, sessões, uploads, aquecimento e cabeçalhos de CDN. **A maior parte do trabalho real está aqui.**
4. [Instalação](docs/pt-BR/04-instalacao.md): três etapas isoladas, em que somente a última mexe no site público.
5. [Publicar e reverter](docs/pt-BR/05-publicar-e-reverter.md): a rotina diária, o que é substituído ou preservado e o que pode sair com segurança em horário comercial.
6. [Tarefas e banco de dados](docs/pt-BR/06-tarefas-e-banco.md): como manter um único consumidor de fila e evoluir o banco com *expandir e contrair*.
7. [Segurança](docs/pt-BR/07-seguranca.md): publicação com menor privilégio, prevenção contra vazamento de segredos e opções de publicação remota.
8. [Solução de problemas](docs/pt-BR/08-solucao-de-problemas.md): sintoma, causa raiz, correção e armadilhas do PowerShell 5.1.
9. [Listas de verificação](docs/pt-BR/09-listas-de-verificacao.md): listas prontas para conferir preparação, virada, cada publicação e manutenção mensal.

---

## O que há neste repositório

| Pasta | O que você encontra |
| :--- | :--- |
| [`demo/`](demo/demo.js) | Demonstração completa da ideia em um único arquivo, sem dependências |
| [`lab/`](lab) | Ambiente local completo com IIS Express, Caddy e uma aplicação web de exemplo |
| [`scripts/`](scripts) | Scripts de servidor: pré-requisitos, instalação, publicação, reversão, estado e atualização de tarefas |
| [`src/`](src) | Módulos PowerShell compartilhados usados pelos scripts |
| [`config/`](config) | Configuração de exemplo (`ab.config.sample.json`) e modelos para IIS e Caddy |
| [`samples/`](samples) | Código pronto para adaptar: `WarmupController.cs`, `JobRunner.cs` e scripts SQL de *expandir/contrair* |
| [`tests/`](tests) | Suíte de testes automatizados dos scripts, regras do IIS e trocas com tráfego ativo |

Os scripts e suas mensagens de saída estão em inglês. O guia em português explica cada comando e cada mensagem.

---

## O que foi testado e o que não foi

A suíte automatizada publica, quebra e reverte versões usando **IIS Express**, **URL Rewrite** e **Caddy 2.11.9** reais enquanto visitantes simulados navegam continuamente durante as trocas, além de aplicar as configurações do IIS em arquivos de configuração de teste isolados:

```powershell
.\tests\Run-Tests.ps1 -Caddy C:\tools\caddy.exe
```

O que a suíte automatizada **não** testa: instalar o serviço do Windows, configurar opções globais do ARR ou alterar um site público real. Execute a instalação primeiro em um servidor de homologação, revise os scripts antes de rodar e mantenha um backup verificado.

---

## Como contribuir e licença

Dúvidas, relatos de problemas, melhorias e experiências reais são bem-vindos em português ou inglês. Veja [CONTRIBUTING.pt-BR.md](CONTRIBUTING.pt-BR.md).

Distribuído sob a [Licença MIT](LICENSE). Use por sua conta e risco e teste cuidadosamente antes de adotar em produção.
