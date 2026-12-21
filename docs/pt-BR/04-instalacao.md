# 4. Instalação

[Anterior: prepare sua aplicação](03-prepare-sua-aplicacao.md) · [Próximo: publicar e reverter](05-publicar-e-reverter.md) · [English](../04-installation.md)

São três etapas. **As duas primeiras não mexem no site público.** Você pode praticar por dias antes da terceira etapa, que exige uma janela de manutenção.

```mermaid
flowchart LR
    S1[1. Lados A e B<br/>sem impacto] --> S2[2. Seletor<br/>sem impacto] --> T[Praticar publicação<br/>e reversão] --> S3[3. Entrada<br/>janela de manutenção]
    S3 -.->|-Undo| T
```

## Antes de começar

- Faça primeiro em um servidor de homologação com a mesma versão do Windows.
- Tenha backup do servidor e uma segunda forma de acesso, caso o site não volte.
- Instale os módulos do IIS: [URL Rewrite](https://www.iis.net/downloads/microsoft/url-rewrite) e [Application Request Routing 3](https://www.iis.net/downloads/microsoft/application-request-routing). **A instalação de um módulo pode reiniciar o IIS e afeta todos os sites do servidor.**
- Habilite o recurso de aquecimento: `Install-WindowsFeature Web-AppInit`.
- Meça quanta memória a aplicação usa hoje. Você precisa de pelo menos a mesma quantidade livre.

## Configurar

1. Copie o repositório para o servidor, por exemplo em `C:\Tools\iis-blue-green-deployment`.
2. Crie `C:\AbDeploy` e copie [`config/ab.config.sample.json`](../../config/ab.config.sample.json) para lá como `ab.config.json`.
3. Preencha os campos:

| Campo | Significado |
| :--- | :--- |
| `root` | Pasta raiz de toda a estrutura |
| `appName` | Nome curto. Vira o prefixo dos pools, sites e serviço |
| `hostName` | Domínio público, sem `https://` |
| `siteName` | Nome exato do site atual no Gerenciador do IIS |
| `selectorPort`, `slotPorts` | Três portas locais livres |
| `runtimeVersion` | `v4.0` para ASP.NET Framework, vazio para ASP.NET Core |
| `healthPath`, `healthText` | Página de saúde e uma palavra obrigatória na resposta |
| `warmupPaths` | Páginas para abrir antes da troca, sem login |
| `publicUrl` | Endereço verificado por fora, passando por DNS, certificado e CDN |
| `preserve` | Itens do lado que pertencem ao servidor e nunca são substituídos |
| `minFreeMemoryMB`, `minFreeDiskGB` | Abaixo disso, a publicação é recusada |
| `watchMinutes` | Tempo de vigilância após a troca |
| `entryRecycleTime` | Horário de reciclagem da entrada, no fuso horário do servidor |
| `jobs` | Pasta e endereço de saúde do executor de tarefas. Remova se não houver |

4. Copie `caddy.exe` para `C:\AbDeploy\selector`, após conferir o checksum publicado.
5. Execute a verificação. Ela não altera nada:

```powershell
.\scripts\Test-AbPrerequisites.ps1 -ConfigPath C:\AbDeploy\ab.config.json
```

## Etapa 1: lados A e B

```powershell
.\scripts\Install-AbSlots.ps1 -ConfigPath C:\AbDeploy\ab.config.json -SourcePath C:\inetpub\MyApp -WhatIf
.\scripts\Install-AbSlots.ps1 -ConfigPath C:\AbDeploy\ab.config.json -SourcePath C:\inetpub\MyApp
```

O script copia a aplicação atual para os dois lados, adiciona as regras em cada `Web.config` e cria os pools `MyApp-A` e `MyApp-B`.

Cada pool é uma nova identidade do Windows. **Conceda aos dois o mesmo acesso que o pool atual possui** fora do site: uploads, logs, certificados e o banco de dados se usar autenticação integrada. Essa é a parte mais esquecida.

## Etapa 2: seletor

```powershell
.\scripts\Install-AbSelector.ps1 -ConfigPath C:\AbDeploy\ab.config.json
```

Agora pratique. Publique a versão atual, publique novamente, reverta e publique algo quebrado de propósito. Os usuários continuam no site original e não vão notar nada.

Observe o consumo de memória com os dois lados aquecidos, no horário mais movimentado do dia.

## Etapa 3: entrada

Em uma janela de manutenção, com a última versão já no lado ativo:

```powershell
.\scripts\Enable-AbEntry.ps1 -ConfigPath C:\AbDeploy\ab.config.json -ConfigureArr
```

`-ConfigureArr` altera duas configurações que valem para **todos os sites do servidor**: ativa o proxy e desliga *Reverse rewrite host in response headers*. Se outro site já usa ARR, verifique antes se ele depende dessas opções. Os valores anteriores são exibidos na tela.

Depois confira, antes de encerrar a janela:

- login, logout e retorno de um provedor externo;
- upload e download de um arquivo grande;
- um endereço com acentos ou caracteres codificados;
- o endereço do visitante no log da aplicação;
- uma página que demore para responder.

**Para voltar atrás**, execute o mesmo script com `-Undo`. O site recebe de volta a pasta e o pool originais. Lembre-se de que essa pasta ainda terá a versão do dia da instalação.

## Permissões de quem publica

Publicar não exige privilégios administrativos no IIS. A conta precisa alterar arquivos nos lados, em `state`, `control` e `staging`. Crie uma conta exclusiva para isso e consulte [segurança](07-seguranca.md).

[Próximo: publicar e reverter](05-publicar-e-reverter.md)
