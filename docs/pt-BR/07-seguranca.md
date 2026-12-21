# 7. Segurança

[Anterior: tarefas e banco de dados](06-tarefas-e-banco.md) · [Próximo: solução de problemas](08-solucao-de-problemas.md) · [English](../07-security.md)

Quem publica um arquivo escolhe o código que executa no servidor. Trate a publicação como acesso administrativo.

## O que a estrutura já faz

- Os lados e o seletor escutam apenas em `127.0.0.1`. Ninguém os alcança pela rede.
- Os lados só aceitam requisições com o **selo**, um valor aleatório que a entrada adiciona. Outro programa na mesma máquina não consegue se passar por um visitante de outro endereço.
- A entrada sempre sobrescreve o selo e o endereço do cliente, impedindo que um visitante os forje.
- A pasta da entrada tem apenas um arquivo. Não há aplicação, DLL nem string de conexão para baixar.
- Arquivos sensíveis comuns na raiz (`.config`, `.json`, `.bak`, `.zip`, `.pfx`) respondem 404 antes de chegar à aplicação.
- O pacote não pode gravar fora do lado, e cada arquivo é conferido após a cópia.
- O seletor roda com conta própria, sem senha e sem privilégios administrativos.

## O que depende de você

**Proteja a pasta raiz.** `Install-AbSlots.ps1` remove permissões herdadas e deixa apenas administradores, o sistema e cada pool em seu próprio lado. Não compartilhe essa pasta na rede.

**Mantenha segredos fora do pacote.** Senhas e chaves pertencem ao `Web.config` do servidor ou, melhor ainda, a uma pasta fora dos lados. Se uma senha já esteve no repositório, troque-a: apagar o arquivo não apaga o histórico.

**Procure arquivos antigos.** Antes da primeira cópia, verifique se o site contém credenciais esquecidas, backups de `Web.config` ou exportações. Copiar o site para dois lados duplica o problema.

**Separe quem publica de quem administra.** A conta do dia a dia só precisa alterar os lados, `state`, `control` e `staging`.

**Teste com as permissões reais.** Nossos testes rodaram com uma conta pessoal de administrador e passaram. A primeira publicação no servidor, com a conta restrita, foi recusada porque ela não podia alterar `Global.asax`. Ninguém foi afetado, mas isso poderia ter sido percebido antes.

## Publicando remotamente

Esses scripts rodam no servidor. Quando várias pessoas publicam, não dê acesso remoto a todas. Há três formas, da mais simples à mais controlada:

| Forma | Como funciona | Atenção |
| :--- | :--- | :--- |
| Agente de build no servidor | GitHub Actions, Azure DevOps ou TeamCity executa o script | Quem altera a pipeline pode publicar. Exija aprovação. Nunca use agente próprio em repositório público |
| [JEA](https://learn.microsoft.com/powershell/scripting/security/remoting/jea/overview) | Sessão remota que aceita apenas os comandos liberados | Não aceite caminho livre como parâmetro |
| Fila assinada | As pessoas depositam um pacote assinado em uma pasta, e uma tarefa agendada com conta limitada verifica e publica | Dá mais trabalho, mas registra quem aprovou e ninguém precisa fazer login no servidor |

Na fila assinada, o servidor guarda apenas as chaves **públicas**. Inclua no conteúdo assinado a operação, a data e a versão que estava no ar, recusando pedidos antigos ou repetidos. Sem isso, alguém poderia reutilizar um pacote válido para restaurar uma versão antiga.

## Depois de instalar, confira por fora

```powershell
curl.exe -I https://www.example.com/Web.config
curl.exe -I https://www.example.com/bin/MyApp.dll
curl.exe -I https://www.example.com/
```

Os dois primeiros devem responder 404. No terceiro, `X-Ab-Slot` e `X-Powered-By` não devem ter valor. Eles podem aparecer vazios porque o URL Rewrite limpa o conteúdo, mas nem sempre o nome do cabeçalho.

Para ocultar também a versão do MVC, adicione `MvcHandler.DisableMvcResponseHeader = true;` em `Application_Start`.

[Próximo: solução de problemas](08-solucao-de-problemas.md)
