<#
  Ein Lauf fuer ein lokales Modell: Server starten, Harness, Pruefung, Server stoppen.
  .\starte_lauf.ps1 -Modell L2 -Aufgabe PILOT -Lauf <ordner> [-Schritte 15] [-Minuten 20]
#>
param(
    [Parameter(Mandatory)][ValidateSet('L1','L2','L5','L6')][string]$Modell,
    [Parameter(Mandatory)][ValidateSet('PILOT','A1','A2','A3')][string]$Aufgabe,
    [Parameter(Mandatory)][string]$Lauf,
    [int]$Schritte = 80,
    [double]$Minuten = 90,
    [int]$MaxAusgabe = 16384
)
$Root = '<stack>'
$Py   = '<stack>\.venv\Scripts\python.exe'
$H    = Join-Path $Root 'praxistests-v2\harness'
$Port = 18100
$Modelle = @{
    L1 = @{ exe = "$Root\01_Runtime\prism-b12232-cuda12.4\llama-server.exe"
            args = @('-m','<modelle>\bonsai\Ternary-Bonsai-2-27B-PTQ1_0.gguf')
            bilder = $false
            sampling = '{"temperature":1.0,"top_p":0.95,"top_k":20,"min_p":0.05}' }
    L2 = @{ exe = "$Root\01_Runtime\llama.cpp-b12939-cuda12.4\llama-server.exe"
            args = @('-m','<modelle>\ollama\blobs\sha256-f5f1dd8920d417aac2718b0bda3403da274301efdd6760b4f0f4b864ff2ad57d',
                     '--mmproj','<modelle>\ollama\blobs\sha256-ac3714bfdddeca31351f2752bf1a63f266f4df87c0b68c895e44945ca704448e')
            bilder = $true
            sampling = '{"temperature":1.0,"top_p":0.95,"top_k":20,"min_p":0.0}' }
    L5 = @{ exe = "$Root\01_Runtime\llama.cpp-b12939-cuda12.4\llama-server.exe"
            args = @('-m','<modelle>\inkling2mini\Inkling-2-Mini-IQ4_NL.gguf',
                     '--mmproj','<modelle>\inkling2mini\mmproj-Inkling-2-Mini-Q8_0.gguf')
            bilder = $true
            sampling = '{"temperature":1.0,"top_p":1.0,"top_k":0,"min_p":0.0}' }
    # L6 nachgeholt am 05.12. (PunkImagine): Flash-Next, Experten von 36 Schichten auf der CPU (Tempotest T6: 34 bei 32K; bei 64K Kontext waren damit 23,4 von 24 GB belegt), kein Bildteil
    L6 = @{ exe = "$Root\01_Runtime\llama.cpp-b12939-cuda12.4\llama-server.exe"
            args = @('-m','<modelle>\strata\models\IQ3_S\Qwen3.8-Flash-Next-GSQ-RCO-IQ3_S-00001-of-00002.gguf','-ncmoe','36')
            bilder = $false
            sampling = '{"temperature":1.0,"top_p":0.95,"top_k":20,"min_p":0.0}' }
}
$m = $Modelle[$Modell]
New-Item -ItemType Directory -Force $Lauf | Out-Null
$srvLog = Join-Path $Lauf 'server.log'
$sargs = $m.args + @('-ngl','99','-fa','on','-ub','1024','-c','65536','--jinja','--host','127.0.0.1','--port',"$Port",'--no-webui','--metrics')
$srv = Start-Process $m.exe -ArgumentList $sargs -RedirectStandardError $srvLog -RedirectStandardOutput "$srvLog.out" -WindowStyle Hidden -PassThru
$ok = $false
for ($i = 0; $i -lt 180; $i++) { try { if ((Invoke-RestMethod "http://127.0.0.1:$Port/health" -TimeoutSec 2).status -eq 'ok') { $ok = $true; break } } catch {}; Start-Sleep 1 }
if (-not $ok) { Stop-Process -Id $srv.Id -ErrorAction SilentlyContinue; throw "Server fuer $Modell nicht bereit, siehe $srvLog" }
try {
    $a = @("$H\agent.py", '--lauf', $Lauf, '--aufgabe', $Aufgabe, '--modell', $Modell, '--endpoint', "http://127.0.0.1:$Port",
           '--schritte', $Schritte, '--minuten', $Minuten, '--max-ausgabe', $MaxAusgabe)
    $env:PT_SAMPLING = $m.sampling
    if ($m.bilder) { $a += '--bilder' }
    Push-Location $H
    & $Py @a 2>&1 | Tee-Object (Join-Path $Lauf 'agent.out')
    Pop-Location
} finally {
    Stop-Process -Id $srv.Id -ErrorAction SilentlyContinue
}
# Pruefung im frischen Container (Modell ist entladen)
$proj = Join-Path $Lauf 'projekt'
& 'docker' run --rm --network none -v "${proj}:/projekt" -v "$H\werkzeuge:/werkzeuge:ro" -v "${Lauf}:/lauf" praxistest-v2:1 python /werkzeuge/pruefe.py $Aufgabe /lauf/pruefbilder 2>&1 | Select-Object -Last 1 | Tee-Object (Join-Path $Lauf 'pruefung.json')





