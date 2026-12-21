# 5. Publicar e reverter

[Anterior: instalação](04-instalacao.md) · [Próximo: tarefas e banco de dados](06-tarefas-e-banco.md) · [English](../05-publish-and-roll-back.md)

## Criar o pacote

O pacote é um ZIP com o conteúdo do site na raiz: `bin`, `Views`, `Content`, `Global.asax`, `Web.config` e assim por diante. Use a saída da etapa de *publish* da compilação, não a pasta bruta do projeto.

```powershell
msbuild MyApp.csproj /p:Configuration=Release /p:DeployOnBuild=true /p:PublishProfile=Folder
Compress-Archive -Path .\publish\* -DestinationPath .\myapp-1.5.0.zip
(Get-FileHash .\myapp-1.5.0.zip).Hash
```

Sempre compile a partir de um commit que já esteja no repositório compartilhado e use um nome de versão que leve de volta a ele, como `1.5.0+3f2a9c1`. Quando algo dá errado, a primeira pergunta é "qual código está no ar?".

## Publicar

```powershell
.\scripts\Publish-AbRelease.ps1 -ConfigPath C:\AbDeploy\ab.config.json `
    -Package C:\builds\myapp-1.5.0.zip -Release 1.5.0 -Sha256 <hash>
```

| Código de saída | Significado | Onde os usuários estão |
| :--- | :--- | :--- |
| 0 | Publicado e monitorado | Nova versão |
| 1 | Recusado ou falhou logo após a troca | Versão anterior |
| 2 | Publicado, mas a vigilância detectou falhas e desfez | Versão anterior |

Mantenha a janela aberta até a vigilância terminar. Ela roda dentro desse processo: se você fechá-la, a versão continua no ar, mas ninguém estará vigiando. Pelo mesmo motivo, inicie a publicação por uma tarefa agendada ou pelo agente do servidor de build na própria máquina, não por uma sessão remota que pode cair.

## O que é substituído e o que é mantido

| Item | O que acontece |
| :--- | :--- |
| Arquivos do pacote | Copiados, e cada um é conferido por hash |
| Arquivos que não estão mais no pacote | **Removidos do lado** |
| Itens em `preserve` | Mantidos como estão no servidor |
| `Web.config` | Mantido. Apenas os `bindingRedirects` são atualizados, pois dependem das DLLs |
| Novas chaves em `appSettings` | Não são criadas. Os nomes aparecem como aviso, nunca os valores |

> **Antes da primeira publicação, compare o servidor com o seu projeto.** Sites antigos costumam ter arquivos colocados diretamente no servidor: uma imagem usada em e-mails, um modelo de planilha ou uma folha de estilo. Como não estão no repositório, a publicação os removeria. Encontramos alguns desses com o nosso ambiente já pronto. Adicione esses arquivos ao projeto ou a `preserve`.

Quando a nova versão exigir uma nova chave, adicione-a ao `Web.config` do lado **inativo** antes de publicar e ao outro lado depois da troca. Alterar o `Web.config` do lado ativo reinicia a aplicação para todos os usuários.

## Reverter

```powershell
.\scripts\Undo-AbRelease.ps1 -ConfigPath C:\AbDeploy\ab.config.json
```

Leva segundos, porque a versão anterior continua em execução. Execute novamente para voltar à nova versão.

O que a reversão **não** desfaz:

- dados gravados pela nova versão;
- e-mails enviados e tarefas já processadas;
- alterações no banco de dados. Veja [a regra das duas versões](06-tarefas-e-banco.md#mudanças-no-banco-de-dados);
- a versão do executor de tarefas. Atualize-o novamente se for necessário.

A reversão não fica disponível se a última publicação foi recusada, pois a preparação já havia substituído a cópia anterior.

## Ver o estado

```powershell
.\scripts\Get-AbStatus.ps1 -ConfigPath C:\AbDeploy\ab.config.json
```

`control\deploy.log` registra cada passo, e `control\history.jsonl` guarda uma linha por operação, com data, usuário e resultado.

## O que pode sair durante o horário comercial

| Mudança | Como fazer | Interrompe as pessoas? |
| :--- | :--- | :--- |
| Código, páginas, scripts, imagens, bibliotecas | Publicar | Não |
| Mudança de banco compatível com a versão no ar | Script primeiro, depois publicar | Não, se o script não travar tabelas em uso |
| Nova chave de configuração | Lado inativo, publicar, outro lado | Não |
| Tarefas em segundo plano | [Atualizar o executor de tarefas](06-tarefas-e-banco.md#atualizando-o-executor-de-tarefas) | Não o site. As tarefas param por cerca de um minuto |
| Mudança incompatível no banco | Janela de manutenção | Sim, e a reversão deixa de ser segura |
| `machineKey`, seletor, entrada, ARR | Janela de manutenção | Sim. Um novo `machineKey` desconecta todos |
| Atualização de Windows ou .NET, reinício do servidor | Janela de manutenção | Sim. Os dois lados estão na mesma máquina |

Evite publicar no minuto mais movimentado do dia ou durante um grande lote de tarefas: o aquecimento disputa processador e memória.

[Próximo: tarefas e banco de dados](06-tarefas-e-banco.md)
