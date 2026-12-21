# 8. Solução de problemas

[Anterior: segurança](07-seguranca.md) · [Próximo: listas de verificação](09-listas-de-verificacao.md) · [English](../08-troubleshooting.md)

Comece pelo estado e pelo log. A maioria das respostas está lá.

```powershell
.\scripts\Get-AbStatus.ps1 -ConfigPath C:\AbDeploy\ab.config.json
Get-Content C:\AbDeploy\control\deploy.log -Tail 30
```

## Mensagens dos scripts

| Mensagem | O que significa | O que fazer |
| :--- | :--- | :--- |
| `Slot B did not become healthy` | A nova versão não subiu ou a página de saúde falhou | Usuários não foram afetados. Veja o Visualizador de Eventos e o log de erros da aplicação no lado. Causas comuns: chave ausente no `Web.config`, permissão do pool, banco desatualizado |
| `Traffic is back on A` | Falhou após a troca e retornou | Mesma investigação. Compare o lado acessado diretamente com o caminho pelo seletor |
| `CRITICAL … the return … was not confirmed` | A nova versão falhou e a antiga também não respondeu | Verifique o próprio servidor: memória, processador, banco de dados e serviço do seletor |
| `There is no previous version ready` | A última publicação a substituiu | Publique novamente o pacote da versão anterior |
| `The state file says A, but the selector is routing to B` | Alguém alterou o arquivo `active-B` manualmente | Confirme qual lado está realmente no ar e corrija `control\state.json` |
| `Another publication is in progress` | Há uma publicação ou vigilância em andamento | Aguarde. Se o processo morreu, o Windows já liberou a trava |
| `Access to the path … is denied` | A conta não consegue alterar um arquivo no lado | Confira arquivos da raiz, como `Global.asax`, e não apenas as pastas |

## Todas as requisições respondem 500.50 ou 500.19

**500.50** em um lado ou na entrada geralmente indica que uma variável de servidor não está na lista de *permitidas* do URL Rewrite. A instalação adiciona essas variáveis. No Gerenciador do IIS, verifique **URL Rewrite > View Server Variables** do site.

**500.19** indica `Web.config` inválido ou ilegível: módulo ausente (URL Rewrite) ou pool sem permissão de leitura. Restaurar o mesmo texto de um arquivo com permissões diferentes já basta para provocar o erro.

## O lado responde 404 quando aberto diretamente

É o comportamento esperado. Sem o selo, o acesso é negado. Use `Get-AbStatus.ps1`.

## O site responde 502.3 ou 504

A entrada não conseguiu resposta. Se for imediato, o seletor ou o lado está parado. Se demorar, a requisição excedeu o limite do ARR, que é de 2 minutos por padrão. `Enable-AbEntry.ps1` define 10 minutos. Considere transformar requisições muito longas em tarefas em segundo plano.

## Após o login, o navegador vai para o endereço errado

O ARR tem uma opção ativada por padrão chamada *Reverse rewrite host in response headers*. Ela troca o host do cabeçalho `Location` pelo domínio público. Quando a aplicação redireciona para um login **externo**, o endereço vira o do seu próprio site e a página não existe. `Enable-AbEntry.ps1 -ConfigureArr` desativa essa opção. A mesma configuração pode alterar o domínio de cookies.

A página de saúde continua respondendo 200 durante todo esse tempo. Por isso a conferência final inclui um login real.

## A aplicação enxerga HTTP ou o endereço 127.0.0.1

A regra `AbRestoreOriginalRequest` não rodou. Verifique se ela vem antes das regras da aplicação e se as variáveis estão permitidas. Se acontecer apenas em `/`, trata-se do documento padrão: veja [endereços e redirecionamentos](03-prepare-sua-aplicacao.md#endereços-e-redirecionamentos).

## Todos foram desconectados na troca

O `machineKey` não é igual nos dois lados, está automático ou `validation` e `decryption` são diferentes.

## O primeiro acesso fica lento após horas sem uso

- Verifique se o pool possui `startMode=AlwaysRunning`, tempo limite de ociosidade 0 e pré-carregamento habilitado, e se o recurso *Application Initialization* está instalado.
- Por padrão, o IIS recicla cada pool a cada 29 horas. Como 29 não é múltiplo de 24, o horário muda todo dia e acaba caindo no meio do expediente. A instalação desliga isso nos lados e define horário fixo para a entrada.
- Se sua aplicação tiver uma regra que bloqueie acesso local, ela também pode estar recusando o aquecimento do IIS.

## Arquivos sumiram após publicar

Eles estavam no servidor, mas não no pacote. Recupere-os do outro lado, que ainda guarda a versão anterior, **antes de publicar de novo**. Depois adicione-os ao projeto ou a `preserve`.

## Tarefas rodam duas vezes ou não rodam

Duas vezes: mais de um pool está consumindo a fila. Nenhuma vez: a variável com o nome do pool está ausente ou diferente. Veja [tarefas em segundo plano](06-tarefas-e-banco.md#tarefas-em-segundo-plano).

## Surpresas do PowerShell que nos custaram tempo

| O que ocorre | Efeito |
| :--- | :--- |
| `[IO.File]::Exists` responde `False` quando há acesso negado | Você acha que o arquivo não existe. Liste a pasta com `-ErrorAction Stop` para diferenciar |
| `Get-ChildItem -Filter *.pub` também retorna `.publish` | Por causa dos nomes curtos 8.3. Compare a propriedade `Extension` |
| `"$url?x=1"` | O PowerShell lê uma variável chamada `url?x`. Escreva `"$($url)?x=1"` |
| `[IO.File]::Replace($a, $b, $null)` | No 5.1, `$null` vira `''` e falha. Use `[NullString]::Value` |
| Valores que passaram por `Where-Object` | Podem ser rejeitados pela API do IIS com *type mismatch*. Converta: `[string]$name` |

[Próximo: listas de verificação](09-listas-de-verificacao.md)
