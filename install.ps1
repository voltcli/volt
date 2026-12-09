#Requires -Version 5.1
[CmdletBinding()]
param(
  [string]$Version
)

$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"

$repo = "voltcli/volt"
$release = if ($Version) { "v$($Version.Trim().TrimStart('v'))" } else { "latest" }
$url = if ($release -eq "latest") {
  "https://github.com/$repo/releases/latest/download/Volt.exe"
} else {
  "https://github.com/$repo/releases/download/$release/Volt.exe"
}

$installDir = Join-Path ([Environment]::GetFolderPath("LocalApplicationData")) "Volt"
New-Item -ItemType Directory -Force -Path $installDir | Out-Null
$target = Join-Path $installDir "Volt.exe"

Write-Host "Downloading Volt from $url"
Invoke-WebRequest -UseBasicParsing -Uri $url -OutFile $target
Unblock-File -Path $target

$userPath = [Environment]::GetEnvironmentVariable("Path", "User")
$entries = @($userPath -split ";" | Where-Object { $_ })
if ($entries -notcontains $installDir) {
  [Environment]::SetEnvironmentVariable("Path", (($entries + $installDir) -join ";"), "User")
  Write-Host "Added $installDir to your user PATH. Open a new terminal to run 'volt'."
}

Write-Host "Volt installed at $target"
