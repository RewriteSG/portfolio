@echo off
cd /d "%~dp0App"
dotnet run --configuration Release --project ProjectEditor.csproj
if errorlevel 1 pause
