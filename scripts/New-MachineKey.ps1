#requires -Version 5.1
<#
.SYNOPSIS Creates a machineKey element. Use the same one in both slots and in the job runner.
.DESCRIPTION The result is a secret: whoever has it can forge authentication cookies. Do not save it in the repository.
#>
$random = [Security.Cryptography.RandomNumberGenerator]::Create()
function New-HexKey([int]$Bytes) { $data = New-Object byte[] $Bytes; $random.GetBytes($data); [BitConverter]::ToString($data).Replace('-', '') }
try { '<machineKey validation="HMACSHA256" validationKey="{0}" decryption="AES" decryptionKey="{1}" />' -f (New-HexKey 64), (New-HexKey 32) }
finally { $random.Dispose() }
