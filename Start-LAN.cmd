@echo off
cd /d "%~dp0"
powershell.exe -NoProfile -Command "$nodePath = (Get-Command node.exe -ErrorAction SilentlyContinue).Source; if (!$nodePath) { $pkg = Get-AppxPackage -Name 'OpenAI.CodexPrimaryRuntime*' | Select-Object -First 1; if ($pkg) { $nodePath=Join-Path $pkg.InstallLocation 'dependencies\node\bin\node.exe' } }; if ($nodePath) { & $nodePath server.cjs --lan } else { Write-Host 'Please install Node.js 22+' }"
pause
