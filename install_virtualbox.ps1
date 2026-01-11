<#
install_virtualbox.ps1
Installs VirtualBox silently via winget (or prompts with download link), enables vboxwebsrv service, and provides instructions to run vboxwebsrv on startup.
Requires: Administrator privileges.
#>

function Ensure-Admin {
    if (-not ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole] "Administrator")) {
        Write-Error "This script must be run as Administrator."
        exit 1
    }
}

Ensure-Admin

# Try winget first
$vbPackage = 'Oracle.VirtualBox'
$found = & winget list --id $vbPackage 2>$null | Out-String
if ($found -match 'VirtualBox') {
    Write-Output 'VirtualBox already installed.'
} else {
    Write-Output 'Attempting to install VirtualBox via winget...'
    $install = & winget install --id $vbPackage -e --silent
    if ($LASTEXITCODE -ne 0) {
        Write-Output 'winget install failed or not available. Please install VirtualBox manually from https://www.virtualbox.org/wiki/Downloads'
        exit 1
    }
}

# Configure vboxwebsrv to run on host and listen on 18083
# Create a scheduled task to run vboxwebsrv at logon (since Windows service for vboxwebsrv is not provided by VirtualBox by default)
$vboxWebCmd = '"C:\\Program Files\\Oracle\\VirtualBox\\vboxwebsrv.exe" -t 0 -H 0.0.0.0 -p 18083'
$taskName = 'StartVBoxWebSrv'

# Remove existing task if present
if (Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue) {
    Unregister-ScheduledTask -TaskName $taskName -Confirm:$false
}

$action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-NoProfile -WindowStyle Hidden -Command \"Start-Process -FilePath 'C:\\Program Files\\Oracle\\VirtualBox\\vboxwebsrv.exe' -ArgumentList '-t','0','-H','0.0.0.0','-p','18083' -NoNewWindow\""
$trigger = New-ScheduledTaskTrigger -AtLogOn
Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -RunLevel Highest -Force

Write-Output "vboxwebsrv scheduled task created. Start it now or reboot to activate."
Write-Output "To start immediately run: Start-Process -FilePath 'C:\\Program Files\\Oracle\\VirtualBox\\vboxwebsrv.exe' -ArgumentList '-t 0 -H 0.0.0.0 -p 18083' -NoNewWindow"

Write-Output "phpVirtualBox is exposed at http://localhost:18083 (and via Traefik at https://vbox.${env:DOMAIN} if DNS/port-forwarding are configured)."
