# 6. Tarefas e banco de dados

[Anterior: publicar e reverter](05-publicar-e-reverter.md) · [Próximo: segurança](07-seguranca.md) · [English](../06-jobs-and-database.md)

## Tarefas em segundo plano

Os dois lados ficam sempre rodando, inclusive o que ninguém vê. Se ambos processarem a fila, tarefas agendadas rodam duas vezes ou executam com o código da versão antiga.

**Deixe um único consumidor, em seu próprio pool:**

1. Crie um terceiro site, como `MyApp-Jobs`, em outra porta local, com pasta e pool próprios.
2. Informe à aplicação qual pool pode processar tarefas. Em [`JobRunner.cs`](../../samples/aspnet-framework/JobRunner.cs), uma variável de ambiente do pool guarda o nome do único autorizado. **Se a variável faltar, ninguém processa.** O oposto faria uma configuração esquecida iniciar um segundo consumidor.
3. Os lados web continuam enfileirando tarefas e exibindo o painel. Eles apenas não as executam.

Confirme no painel que há **apenas um** servidor registrado.

### Atualizando o executor de tarefas

O site e as tarefas são atualizados separadamente. Entre uma atualização e outra, uma tarefa criada pela versão nova pode ser executada pela antiga, portanto mantenha os parâmetros compatíveis.

Configure `jobs` em `ab.config.json` e, depois que a publicação estabilizar:

```powershell
.\scripts\Update-AbJobRunner.ps1 -ConfigPath C:\AbDeploy\ab.config.json `
    -ConnectionString 'Server=.;Database=MyApp;Integrated Security=true'
```

O script recusa continuar se houver tarefa em execução, faz backup, copia a versão ativa e restaura a anterior se o executor não subir.

O que aprendemos na prática:

- **Olhe a agenda, não apenas a fila.** Uma fila vazia às 10:59:50 não ajuda se existe uma tarefa a cada hora cheia. Nosso executor leva cerca de um minuto para subir, então só começamos quando a próxima tarefa está a mais de 150 segundos de distância.
- **Confirme se a janela realmente existe.** Primeiro pedimos 210 segundos livres. Com tarefas a cada cinco minutos, isso quase nunca acontecia e a atualização era adiada indefinidamente.
- **Aguarde a vigilância terminar.** Se o site voltar sozinho, o executor não pode ficar na versão recusada.
- **Saiba o que acontece com uma tarefa perdida.** Alguns agendadores executam depois; outros ignoram.

## Mudanças no banco de dados

Durante a troca, e enquanto você quiser poder reverter, **duas versões do código usam o mesmo banco de dados**. Toda alteração precisa ser aceita por ambas.

A técnica se chama *expand and contract* (expandir e contrair):

```mermaid
flowchart LR
    X[1. Expandir<br/>adicionar sem quebrar] --> P[2. Publicar<br/>o código que já usa] --> F[3. Preencher<br/>em pequenos lotes] --> C[4. Contrair<br/>em publicação posterior]
```

| Etapa | Exemplo | Quando |
| :--- | :--- | :--- |
| [Expandir](../../samples/sql/01-expand.sql) | Nova coluna que aceita `NULL`, nova tabela, novo índice | Antes de publicar |
| Publicar | Código que lê e grava a nova coluna e tolera que esteja vazia | |
| [Preencher](../../samples/sql/02-backfill.sql) | Copiar os dados antigos em lotes pequenos | Depois que estabilizar |
| [Contrair](../../samples/sql/03-contract.sql) | Remover a coluna antiga | Quando A, B **e o executor de tarefas** não a usarem mais |

Sem janela de manutenção, nunca:

- remova ou renomeie uma coluna ou tabela em uso;
- adicione uma coluna `NOT NULL` sem valor padrão;
- altere um tipo de dado de forma que a versão anterior não consiga ler;
- mude o significado de um valor sem mudar o nome dele.

**Entity Framework:** desative migrações automáticas. Com duas cópias subindo, ambas tentariam alterar o banco e a antiga poderia se recusar a iniciar diante de um modelo desconhecido. Execute os scripts manualmente ou em uma etapa separada da entrega.

[Próximo: segurança](07-seguranca.md)
