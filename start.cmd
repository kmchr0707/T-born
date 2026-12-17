@echo off
cd /d "%~dp0"
where node.exe >nul 2>&1
if not errorlevel 1 (
  node start.cjs
  goto done
)
for /d %%D in ("%ProgramFiles%\WindowsApps\OpenAI.CodexPrimaryRuntime.*") do if exist "%%~fD\dependencies\node\bin\node.exe" (
  "%%~fD\dependencies\node\bin\node.exe" start.cjs
  goto done
)
echo Node.js 22+ is required. Please install Node.js.
:done
pause
