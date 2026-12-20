# Publicação A/B em um único servidor IIS

Uma aplicação ASP.NET Framework pode demorar para iniciar depois de trocar a DLL. Em vez de copiar arquivos sobre a aplicação que está atendendo, mantenha duas cópias independentes e aqueça a próxima antes de enviar tráfego a ela. A economia vem de compartilhar o servidor. A contrapartida é precisar de memória e CPU para as duas versões ao mesmo tempo. Uma pane na máquina ainda derruba ambas.

## Teste em dois minutos

Use Node.js 22 ou posterior e execute `node demo.js`. O exemplo abre três portas aleatórias em 127.0.0.1 e fecha tudo ao terminar. Não há dependências externas. O teste falha com código diferente de zero se uma das verificações falhar.

1. Uma resposta longa começa em A e fica aguardando.
2. Vinte clientes fazem dez leituras cada um. B é aquecida e recebe novas conexões.
3. A resposta antiga termina em A. O seletor volta a A.
4. A próxima tentativa de ativar B provoca um 503 apenas na sonda de saúde. O seletor retorna a A e verifica o retorno. A tentativa seguinte é bloqueada antes da troca.

O exemplo demonstra a escolha do destino por requisição. Usa HTTP local e um seletor em memória. Não o exponha à internet. Ele não implementa TLS, persistência, autenticação, WebSocket ou o gerenciamento de processos do IIS.

## Arquitetura para o IIS

```text
Cliente -> HTTPS fixo no IIS -> ARR -> seletor local -> site A, pool A
                                                    -> site B, pool B
Agendador -> executor exclusivo -> fila
A, B e executor -> banco e arquivos compartilhados autorizados
```

| Componente | Como configurar | Verificação |
| --- | --- | --- |
| Entrada | Pasta dedicada, pool sem aplicação ASP.NET, certificado e vínculos fixos. Configure URL Rewrite e ARR uma vez. | Responder pelo domínio e pela origem, com SNI correto. |
| Seletor | Escutar somente no loopback. Usar um proxy com suporte a troca sem encerrar respostas em andamento. | Identificar o destino real em uma sonda protegida. Testar a reinicialização do seletor. |
| Sites | Dois pools e pastas distintos. Portas internas diferentes. Sem tarefas agendadas nas duas cópias web. | Aquecer cada aplicação e confirmar versão, acesso ao banco e HTML esperado. |
| Publicador | Conta limitada, operação assinada e com validade, fila exclusiva, trava e histórico. | Recusar assinatura desconhecida, revisão antiga, repetição e caminho fora do pacote. |
| Executor | Pool próprio, uma única instância consumindo a fila. | Conferir identidade, sinal de atividade e trabalho em curso antes e depois de cada atualização. |

### O que aprendemos na migração

* Trocar o vínculo HTTPS entre sites pode causar 404 mesmo após o IIS informar que iniciou. Mantenha o certificado no mesmo site. A primeira instalação das regras também pode reiniciar a aplicação. Abra uma janela para essa mudança.
* Uma página estática não valida uma aplicação dinâmica. Um login pode retornar 200 e ainda encaminhar o usuário ao domínio errado. Valide o destino do redirecionamento, o retorno autenticado, imagens, anexos e todos os cookies. Limite as correções de cabeçalho à aplicação e ao cookie afetado.
* Ao restaurar um arquivo, confira também a permissão de leitura do pool. Restaurar o mesmo texto com permissões diferentes pode causar 500.19.
* Não derive o endereço externo diretamente de cabeçalhos enviados pelo cliente. Descarte os valores de encaminhamento não confiáveis na borda e preserve apenas os valores fornecidos pelos proxies conhecidos.
* Compartilhe as chaves da aplicação de forma protegida, com algoritmos e cookies compatíveis. A primeira substituição de chaves geradas automaticamente pode exigir novo login. Sessões em memória, lotes de upload e notificações locais precisam de armazenamento compartilhado ou de um plano explícito de drenagem.
* Uma conexão longa de notificações pode nunca deixar o contador de requisições chegar a zero. Diferencie-a de uma gravação. Não repita automaticamente um POST após timeout. Use identificadores idempotentes para operações críticas.
* Desacople a fila do site. Ver duas versões do site saudáveis não prova que os relatórios estejam atualizados. Monitore a versão do consumidor e teste um trabalho em fila isolada.
* Reserve espaço para base, cópias, temporários e recuperação. Meça os picos de aquecimento com carga realista. Reduza a concorrência ou adie a troca se a máquina estiver saturada.
* Publique o painel por substituição atômica com tentativas limitadas. Um leitor mantendo o arquivo aberto pode esconder o erro original. Preserve um histórico separado e registre etapa, horário e identificador, sem cookies ou parâmetros de autenticação.

### Sequência de publicação

1. Adquira uma trava. Registre versão e destino ativos. Recuse pacote expirado ou baseado em outra revisão. Preserve uma cópia recuperável fora da pasta que será reescrita.
2. Monte a candidata em uma pasta inativa e valide o manifesto. Não copie segredos do computador de desenvolvimento. Verifique bibliotecas, redirecionamentos de versão, views, recursos, permissões e manuais.
3. Execute sondas privadas protegidas. Confira conteúdo, versão, latência e acesso negado sem autorização. Passe pelo proxy com o mesmo comportamento do endereço público.
4. Altere somente a seleção interna. Garanta que uma requisição já encaminhada termine no destino original. Evite reciclar o pool anterior enquanto houver operações.
5. Verifique várias vezes a origem e o endereço público, evitando cache. Compare a versão esperada. Se falhar, restaure a seleção anterior, valide a recuperação e bloqueie novas ações em caso de dúvida.
6. Registre o resultado confirmado. Controle o prazo de retenção da versão anterior. A próxima publicação pode substituir a única cópia de retorno rápido.
7. Atualize o executor separadamente quando necessário, com fila drenada, backup e confirmação de instância única. Um rollback web não desfaz alterações de dados, mensagens enviadas ou trabalhos já processados.

Para o banco, publique primeiro mudanças compatíveis com as duas versões. Preencha dados novos gradualmente. Remova colunas antigas somente quando a versão anterior não precisar mais delas, inclusive no executor. Guarde arquivos enviados pelos usuários fora da árvore descartável de versões.

### Ensaio antes de abrir ao público

Use portas privadas e banco de teste. Bloqueie e-mails, pagamentos e integrações reais no laboratório. Teste duas compilações diferentes, quatro perfis independentes, uma operação longa, escrita reversível, login externo, imagens protegidas, reconexão de notificações e falha induzida. Meça respostas, latência, identidade da versão e erros antes, durante e depois. Teste também disco cheio, CPU alta, agente parado, interrupção antes da confirmação e reinício da máquina.

Amostras bem-sucedidas indicam o que foi observado durante o teste. Não garantem disponibilidade contínua. Mantenha um procedimento de recuperação independente do publicador.
