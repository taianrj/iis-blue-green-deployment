# 9. Listas de verificação

[Anterior: solução de problemas](08-solucao-de-problemas.md) · [Sumário](../../README.pt-BR.md#guia-passo-a-passo) · [English](../09-checklists.md)

## A aplicação está pronta?

- [ ] O `machineKey` é fixo e igual em todas as cópias.
- [ ] Sessão, assistentes e envios em partes sobrevivem à troca de lado.
- [ ] Arquivos enviados pelos usuários ficam fora dos lados.
- [ ] A página de saúde abre o banco de dados e falha quando algo está faltando.
- [ ] Apenas um pool processa tarefas em segundo plano.
- [ ] Migrações automáticas estão desligadas.
- [ ] Todo arquivo do servidor existe no projeto ou está em `preserve`.
- [ ] Não há credenciais esquecidas nem backups na pasta do site.

## O servidor está pronto?

- [ ] Há memória livre para uma segunda cópia no horário de pico.
- [ ] `Test-AbPrerequisites.ps1` terminou sem falhas.
- [ ] Os dois novos pools têm acesso a pastas, certificados e banco de dados.
- [ ] Foi testado em um servidor de homologação.
- [ ] Há backup e uma segunda forma de acesso.

## Janela de manutenção da entrada

- [ ] Publicação, falha e reversão foram praticadas sem tocar no site público.
- [ ] O lado ativo tem a versão que está no ar hoje.
- [ ] Outros sites que usam ARR foram conferidos.
- [ ] Após ativar: login, logout, login externo, upload, download e página lenta.
- [ ] O endereço do visitante aparece corretamente no log.
- [ ] Arquivos sensíveis respondem 404 por fora.
- [ ] O comando para desfazer está anotado.

## A cada publicação

- [ ] O código está no repositório compartilhado e o pacote veio daquele commit.
- [ ] O banco de dados é compatível com a versão no ar e com a nova.
- [ ] Novas chaves de configuração já estão no lado inativo.
- [ ] Não há grande lote de tarefas nos próximos minutos.
- [ ] Após a troca, alguém conferiu a funcionalidade alterada.
- [ ] A vigilância terminou.
- [ ] O executor de tarefas foi atualizado, se houver um.

## Todo mês

- [ ] Pratique uma reversão. Uma reversão nunca testada é apenas uma esperança.
- [ ] Revise quem pode publicar.
- [ ] Confira disco, log e histórico.
- [ ] Atualize o Caddy após ler as notas de versão.
