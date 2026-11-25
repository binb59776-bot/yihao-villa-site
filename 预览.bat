@echo off
chcp 65001 >nul
cd /d "%~dp0"
set ASTRO_TELEMETRY_DISABLED=1
set APPDATA=%~dp0.appdata
echo [1/3] 生成拼音 slug ...
"C:\Program Files\nodejs\node.exe" tools\gen_case_slug.mjs
echo [2/3] 构建站点 ...
call "node_modules\.bin\astro.cmd" build
if errorlevel 1 ( echo 构建失败，把上面的报错发给 Codex & pause & exit /b 1 )
echo [3/3] 启动预览 http://127.0.0.1:4321
start "" "http://127.0.0.1:4321"
"C:\Program Files\nodejs\node.exe" tools\serve.cjs 4321
pause
