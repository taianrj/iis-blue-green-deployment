# 2. Laboratório local

[Anterior: como funciona](01-como-funciona.md) · [Próximo: prepare sua aplicação](03-prepare-sua-aplicacao.md) · [English](../02-local-lab.md)

O laboratório executa os mesmos scripts usados no servidor, no seu próprio computador. Não precisa de permissão de administrador e não mexe no IIS. Tudo fica dentro de uma única pasta temporária.

## O que você precisa

- Windows 10 ou 11 com Windows PowerShell 5.1, que já vem instalado.
- **IIS Express**, que acompanha o Visual Studio.
- **Caddy para Windows**, obtido nas [versões oficiais](https://github.com/caddyserver/caddy/releases). Baixe o arquivo `windows_amd64.zip`, compare o checksum com o publicado e extraia `caddy.exe`.

Se um deles estiver ausente, um pequeno programa em Node.js entra no lugar. O conceito é o mesmo, mas nesse caso você não estará testando o componente real.

## Iniciar

```powershell
$config = .\lab\Start-AbLab.ps1 -Caddy C:\tools\caddy.exe
.\scripts\Get-AbStatus.ps1 -ConfigPath $config
```

```text
Active      : A
Release     : initial
RollbackTo  : not available
Selector    : OK
SlotA       : OK
SlotB       : OK
```

Se o PowerShell recusar a execução dos scripts, libere apenas nesta janela: `Set-ExecutionPolicy -Scope Process Bypass`.

> Os lados só respondem a quem conhece o selo, portanto abrir o endereço do laboratório no navegador retorna 404. Isso é intencional: no servidor, apenas a entrada consegue acessar os lados.

## Exercício 1: publicar

```powershell
.\lab\New-LabPackage.ps1 -Version 2 -Output $env:TEMP\lab-2.zip
.\scripts\Publish-AbRelease.ps1 -ConfigPath $config -Package $env:TEMP\lab-2.zip -Release 2
```

Leia as mensagens. O lado B é preparado, conferido, aquecido e só então recebe o tráfego. No laboratório a vigilância dura 30 segundos em vez de 10 minutos.

## Exercício 2: reverter

```powershell
.\scripts\Undo-AbRelease.ps1 -ConfigPath $config
.\scripts\Undo-AbRelease.ps1 -ConfigPath $config
```

O primeiro comando volta para a versão inicial. O segundo retorna para a versão 2. Nada é copiado: as duas versões continuam em execução.

## Exercício 3: publicar uma versão que não sobe

```powershell
.\lab\New-LabPackage.ps1 -Version 3 -Output $env:TEMP\lab-3.zip -Broken
.\scripts\Publish-AbRelease.ps1 -ConfigPath $config -Package $env:TEMP\lab-3.zip -Release 3
.\scripts\Get-AbStatus.ps1 -ConfigPath $config
```

A publicação é recusada e a versão 2 continua no ar. Repare em `RollbackTo: not available`: o lado que guardava a versão anterior agora contém a versão quebrada.

## Exercício 4: publicar uma versão que falha depois

```powershell
.\lab\New-LabPackage.ps1 -Version 4 -Output $env:TEMP\lab-4.zip -BreaksAfter 8
.\scripts\Publish-AbRelease.ps1 -ConfigPath $config -Package $env:TEMP\lab-4.zip -Release 4
```

Ela passa nas verificações iniciais e começa a falhar durante a vigilância. Após duas falhas seguidas, o tráfego volta sozinho para a versão anterior.

## Encerrar

```powershell
.\lab\Stop-AbLab.ps1
```

Isso encerra apenas os processos iniciados pelo laboratório e remove a pasta temporária.

[Próximo: prepare sua aplicação](03-prepare-sua-aplicacao.md)
