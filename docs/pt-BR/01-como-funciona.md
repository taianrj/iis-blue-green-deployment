# 1. Como funciona

[Sumário](../../README.pt-BR.md#guia-passo-a-passo) · [Próximo: laboratório local](02-laboratorio-local.md) · [English](../01-how-it-works.md)

## O problema

Quando você copia uma nova compilação por cima de um site ASP.NET em execução, o IIS reinicia a aplicação. Durante o reinício:

- as requisições esperam a aplicação carregar, o que pode levar de alguns segundos a mais de um minuto;
- quem está usando o sistema pode ver erros, porque arquivos de duas versões ficam misturados durante a cópia;
- se a nova versão tiver um defeito, todo mundo descobre ao mesmo tempo, e voltar significa copiar tudo de novo.

## A ideia

Manter duas cópias, **A** e **B**. Apenas uma fica no ar. Para publicar:

1. atualize a cópia que ninguém está usando;
2. inicie essa cópia e confira se ela realmente funciona;
3. direcione as novas requisições para ela;
4. mantenha a cópia antiga rodando, pronta para receber o tráfego de volta.

Isso é conhecido como *publicação blue/green*. Aqui as cópias são chamadas de **lados** (*slots*).

## As partes

| Parte | O que é | Por que existe |
| :--- | :--- | :--- |
| **Entrada** | O site do IIS que já tem seu domínio e certificado, com uma pasta vazia e apenas um `Web.config` | O certificado e os vínculos nunca mudam. Também bloqueia arquivos sensíveis e oculta cabeçalhos internos |
| **Seletor** | Caddy, escutando apenas em `127.0.0.1` | Escolhe o lado em cada requisição. Faz a troca sem reiniciar nada |
| **Lados A e B** | Dois sites no IIS com pasta e pool próprios, em portas locais | Um pode ser parado, atualizado e iniciado sem afetar o outro |
| **Executor de tarefas** | Um pool separado que processa tarefas em segundo plano (opcional) | Se os dois lados processassem a fila, cada tarefa rodaria duas vezes |
| **Pasta de controle** | Estado, histórico, log, trava e um segredo chamado *selo* | Registra o que está no ar e impede duas publicações simultâneas |

## O caminho de uma requisição

```mermaid
sequenceDiagram
    participant V as Visitante
    participant E as Entrada (IIS)
    participant S as Seletor (Caddy)
    participant A as Lado A
    participant B as Lado B
    V->>E: GET https://www.example.com/orders
    E->>S: http://127.0.0.1:18080/orders<br/>+ selo + endereço do cliente
    Note over S: O arquivo state/active-B existe? Não
    S->>A: mesma requisição
    Note over A: Confere o selo e restaura<br/>host, HTTPS e endereço do cliente
    A-->>V: resposta
    Note over S: Uma publicação cria state/active-B
    V->>E: próxima requisição
    E->>S: mesmo caminho
    S->>B: agora o lado B responde
```

**A troca é um arquivo.** Se `state\active-B` existe, o lado B responde. Se não existe, o lado A responde. O Caddy verifica o arquivo a cada requisição, então não há recarga de configuração nem reinício. Requisições que já estavam em andamento terminam no lado onde começaram.

**A aplicação não percebe o proxy.** Os lados recebem HTTP comum da própria máquina. Regras de reescrita devolvem o host original, o protocolo e o endereço do visitante, mantendo redirecionamentos, cookies seguros e logs funcionando. As regras só confiam em requisições que carregam o selo adicionado pela entrada.

## Por que não algo mais simples?

| Alternativa | Por que não paramos aí |
| :--- | :--- |
| Mover o vínculo HTTPS de um site para outro | Não é instantâneo. Durante a troca, o IIS pode responder 404 ou apresentar o certificado errado |
| Mudar o caminho físico do site | Reinicia a aplicação no momento da troca, que é justamente o que queremos evitar |
| Alternar diretamente com server farms do ARR | Funciona, mas a seleção fica na configuração global do IIS. Com o arquivo, quem publica não precisa de privilégios administrativos do IIS |
| `app_offline.htm` | Bom para avisar que o site está fora do ar. O objetivo aqui é não ficar fora do ar |

## Uma publicação, passo a passo

```mermaid
flowchart TD
    P[Pacote .zip] --> C{Pacote válido,<br/>memória e disco livres?}
    C -->|não| R1[Recusado.<br/>Nada mudou]
    C -->|sim| O[Prepara o lado inativo<br/>e confere cada arquivo]
    O --> W{Saudável após<br/>iniciar?}
    W -->|não| R2[Recusado.<br/>Usuários seguem na versão anterior]
    W -->|sim| T[Troca]
    T --> V{Novo lado<br/>confirmado?}
    V -->|não| B1[Tráfego volta<br/>sozinho]
    V -->|sim| M{10 minutos de<br/>vigilância}
    M -->|duas falhas seguidas| B1
    M -->|tudo certo| F([Publicado])
```

Uma consequência merece atenção: **a versão anterior fica no lado que receberá a próxima publicação.** Assim que uma nova começa a ser preparada, a antiga deixa de existir. Se essa publicação for recusada, os usuários continuam bem, mas não haverá versão para reverter até a próxima publicação bem-sucedida.

[Próximo: laboratório local](02-laboratorio-local.md)
