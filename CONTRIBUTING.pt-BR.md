# Como contribuir

[English](CONTRIBUTING.md) · **Português (Brasil)**

Dúvidas, relatos de problemas e melhorias são bem-vindos em português ou inglês.

- **Ao relatar um problema:** descreva o que você fez, o que esperava acontecer e o que aconteceu de fato. Inclua as versões do Windows, do IIS e do Caddy, além das últimas linhas de `control\deploy.log`.
- **Antes de publicar qualquer informação:** remova nomes de domínio reais, endereços IP, chaves, o conteúdo de `control\seal.txt` e strings de conexão.
- **Ao alterar um script:** execute `.\tests\Run-Tests.ps1 -Caddy <caminho-para-caddy.exe>` e adicione um caso de teste que falhe sem a sua alteração. Os scripts precisam continuar funcionando no Windows PowerShell 5.1.
- **Ao alterar o guia:** atualize os dois idiomas, `docs/` e `docs/pt-BR/`. Se conseguir escrever apenas em um deles, avise no pull request.

Encontrou uma falha de segurança? Não abra uma issue pública. Use **Security > Report a vulnerability** neste repositório.
