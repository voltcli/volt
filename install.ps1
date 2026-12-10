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
$download = Join-Path $installDir "Volt.exe.download"

Write-Host "Downloading Volt from $url"
if (Test-Path $download) { Remove-Item $download -Force }
Invoke-WebRequest -UseBasicParsing -Uri $url -OutFile $download
if ((Get-Item $download).Length -lt 1MB) {
  Remove-Item $download -Force
  throw "The downloaded Volt.exe looks incomplete. Nothing was changed."
}

# Replace the previous build instead of leaving another copy behind. A running Volt keeps its executable locked, so
# stop it first, then remove the old file and move the new one into place.
if (Test-Path $target) {
  try {
    Remove-Item $target -Force
  } catch {
    Write-Host "Closing the running Volt so it can be updated..."
    Get-Process -Name "Volt" -ErrorAction SilentlyContinue | Stop-Process -Force
    Start-Sleep -Milliseconds 500
    try {
      Remove-Item $target -Force
    } catch {
      Remove-Item $download -Force -ErrorAction SilentlyContinue
      throw "Could not replace $target. Close Volt and run this command again."
    }
  }
}
Move-Item -Force $download $target
Unblock-File -Path $target

$userPath = [Environment]::GetEnvironmentVariable("Path", "User")
$entries = @($userPath -split ";" | Where-Object { $_ })
if ($entries -notcontains $installDir) {
  [Environment]::SetEnvironmentVariable("Path", (($entries + $installDir) -join ";"), "User")
  Write-Host "Added $installDir to your user PATH. Open a new terminal to run 'volt'."
}

Write-Host "Volt installed at $target"
$installed = try { & $target --version 2>$null } catch { $null }
if ($installed) { Write-Host "Installed version: $installed" }
Write-Host "Run this same command any time to update; the previous Volt.exe is replaced."
