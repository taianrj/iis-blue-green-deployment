# 3. Prepare sua aplicação

[Anterior: laboratório local](02-laboratorio-local.md) · [Próximo: instalação](04-instalacao.md) · [English](../03-prepare-your-application.md)

A infraestrutura é a parte fácil. O que decide se os usuários vão perceber a troca é como a aplicação lida com **duas cópias ao mesmo tempo**. Percorra esta lista antes de instalar qualquer coisa.

## O login precisa sobreviver à troca

O ASP.NET assina o cookie de autenticação usando o `machineKey`. Se cada lado gerar o seu, todo mundo é desconectado a cada publicação.

Gere uma chave única e use-a nos dois lados e no executor de tarefas:

```powershell
.\scripts\New-MachineKey.ps1
```

Coloque o resultado dentro de `<system.web>` no `Web.config` do servidor. Trata-se de um segredo: quem tiver essa chave pode forjar um login. Não faça commit dela. Na primeira vez em que você substituir uma chave automática, os usuários precisarão entrar novamente, portanto faça isso fora do horário comercial.

No ASP.NET Core, usa-se Data Protection: salve as chaves em uma pasta compartilhada e defina o mesmo `SetApplicationName` nas duas cópias.

## Nada importante apenas em memória

| Se a aplicação guarda em memória | Após a troca | O que fazer |
| :--- | :--- | :--- |
| Sessão (`InProc`) | A sessão fica vazia no outro lado | Use SQL Server ou Redis, ou guarde menos informações na sessão |
| Etapas de assistente, importação ou envio em partes | A etapa seguinte não encontra a anterior | Salve o progresso no banco de dados ou em uma pasta compartilhada |
| Cache | Fica vazio ou exibe dados antigos | Aceite o cache vazio. Expire por tempo ou por um número de versão compartilhado |
| Usuários online, notificações em tempo real | Quem está em A não recebe o que foi enviado em B | Use um canal compartilhado (banco de dados, backplane Redis) |

## Arquivos enviados pelos usuários

Eles não podem ficar dentro da pasta do lado, porque uma publicação torna o lado igual ao pacote. Mova esses arquivos para uma pasta externa e conceda acesso aos dois pools.

Se não puder movê-los agora, liste a pasta em `preserve`. Ela não será apagada, mas **cada lado terá sua própria cópia**: um arquivo enviado enquanto A está no ar não existe em B.

## Uma página que comprove que a aplicação funciona

A publicação só prossegue se a página de saúde responder 200. Uma página que sempre responde 200 aprova uma versão quebrada. Uma boa página de saúde:

- abre a conexão com o banco de dados;
- carrega o que o primeiro visitante precisaria;
- responde outro código se qualquer etapa falhar, sem exibir o texto do erro;
- não envia mensagens, não grava dados de negócio e não dispara tarefas.

Há um exemplo em [`samples/aspnet-framework/WarmupController.cs`](../../samples/aspnet-framework/WarmupController.cs). Inclua em `warmupPaths` as páginas mais usadas que abrem sem login: compilar as views costuma ser a parte mais lenta.

## Tarefas em segundo plano

Se a aplicação usa Hangfire, Quartz ou timers, os dois lados executariam tudo em duplicidade. Leia [tarefas em segundo plano](06-tarefas-e-banco.md#tarefas-em-segundo-plano) e separe-as **antes** da instalação.

## O banco de dados

As duas versões usam o mesmo banco, durante a troca e enquanto você quiser poder reverter. Leia [mudanças no banco de dados](06-tarefas-e-banco.md#mudanças-no-banco-de-dados).

## Endereços e redirecionamentos

- Use endereços relativos ou monte-os a partir da requisição. As regras restauram o host público e o HTTPS.
- No Web Forms com documento padrão (`Default.aspx`), o IIS executa `/` como uma requisição filha interna e os valores restaurados se perdem. Adicione uma reescrita de `/` para a página, como em [`lab/app/Web.config`](../../lab/app/Web.config). Só descobrimos isso testando.
- Se você usa login externo, confira se o redirecionamento realmente aponta para o provedor. Veja [o ARR altera os redirecionamentos](08-solucao-de-problemas.md#após-o-login-o-navegador-vai-para-o-endereço-errado).

## Atrás de uma CDN

A entrada vê o endereço da CDN, não o do visitante. Se a aplicação limita tentativas por IP, leia o cabeçalho da CDN (`CF-Connecting-IP`, `X-Forwarded-For`) **apenas** quando a conexão vier dos endereços publicados dessa CDN. Confiar no cabeçalho de qualquer origem permite que um atacante escolha o próprio endereço.

## ASP.NET Core

Funciona com o ASP.NET Core Module: defina `runtimeVersion` como `""`. Duas diferenças: `app_offline.htm` para o processo normalmente, mas use `UseForwardedHeaders` ou mantenha as variáveis de servidor das regras do lado depois de testar qual opção sua aplicação respeita. Essa combinação não é coberta pelos testes deste repositório.

[Próximo: instalação](04-instalacao.md)
