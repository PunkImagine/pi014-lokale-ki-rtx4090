<#
  Block 2 (Bauauftraege) und Block 3 (Videomaterial) des Nachtlaufs.
  Wird von Start-Nachtlauf.ps1 -Block 2 aufgerufen (Vorpruefung, Wachhalten, Cassian/Ollama dort).
  Direkt: .\nacht_block2.ps1 -Ziel <ergebnisordner> [-Nur 'L2-A1','F1-A1'] [-Minuten 90] [-Schritte 80]
#>
param(
    [Parameter(Mandatory)][string]$Ziel,
    [string[]]$Nur,
    [double]$Minuten = 90,
    [int]$Schritte = 80
)
$ErrorActionPreference = 'Continue'
$B      = '<repo>'
$H      = "$B\harness"
$Py     = '<stack>\.venv\Scripts\python.exe'
$Docker = 'docker'
$Log    = Join-Path $Ziel 'block2.log'
New-Item -ItemType Directory -Force $Ziel | Out-Null
function Schreib([string]$t) { "{0}  {1}" -f (Get-Date -Format 'HH:mm:ss'), $t | Tee-Object -FilePath $Log -Append }

$reihe = Select-String -Path "$B\REIHENFOLGE.md" -Pattern '^\|\s*\d+\s*\|\s*(\S+)\s*\|' | ForEach-Object { $_.Matches[0].Groups[1].Value }
if ($Nur) { $Nur = @($Nur -split ',' | ForEach-Object { $_.Trim() } | Where-Object { $_ }); $reihe = $reihe | Where-Object { $Nur -contains $_ } }
Schreib "Block 2: $($reihe.Count) Laeufe: $($reihe -join ', ')"

function F1-Lauf([string]$aufgabe, [string]$lauf) {
    $cwd = "<f1-arbeitsordner>\$(Split-Path $lauf -Leaf)"
    New-Item -ItemType Directory -Force $cwd, $lauf | Out-Null
    $cfg = @{ mcpServers = @{ praxistest = @{ command = $Py; args = @("$H\mcp_server.py")
              env = @{ PT_LAUF = $lauf; PT_AUFGABE = $aufgabe; PT_MINUTEN = "$Minuten"; PT_SCHRITTE = "$Schritte" } } } } | ConvertTo-Json -Depth 5
    [IO.File]::WriteAllText("$cwd\mcp.json", $cfg, (New-Object Text.UTF8Encoding $false))
    $aufg = & $Py -c "import sys; sys.path.insert(0, r'$H'); from agent import lade_aufgabe, system_prompt; print(system_prompt() + '\n\n---\n\n' + lade_aufgabe('$aufgabe') + '\n\nBudget: $Schritte Werkzeugaufrufe und $([int]$Minuten) Minuten. Arbeitsordner ist /projekt. Nutze ausschliesslich die Werkzeuge des Servers praxistest.')"
    [IO.File]::WriteAllText("$cwd\prompt.txt", ($aufg -join "`n"), (New-Object Text.UTF8Encoding $false))
    $cmd = "@echo off`r`ncd /d $cwd`r`nclaude -p --model claude-opus-5-5 --tools `"`" --strict-mcp-config --mcp-config `"$cwd\mcp.json`" --allowedTools `"mcp__praxistest__*`" --no-session-persistence --output-format stream-json --verbose < `"$cwd\prompt.txt`" > `"$lauf\claude-stream.jsonl`" 2>&1"
    [IO.File]::WriteAllText("$cwd\f1.cmd", $cmd, [Text.Encoding]::ASCII)
    $p = Start-Process cmd.exe -ArgumentList '/c', "`"$cwd\f1.cmd`"" -WindowStyle Hidden -PassThru
    if (-not $p.WaitForExit([int](($Minuten + 10) * 60 * 1000))) {
        Schreib "  F1 ueber Zeitbudget, wird beendet"
        & taskkill /T /F /PID $p.Id | Out-Null
    }
    & $Docker rm -f ("pt2-" + (Split-Path $lauf -Leaf).ToLower().Replace('_', '-')) 2>$null | Out-Null
    $proj = Join-Path $lauf 'projekt'
    & $Docker run --rm --network none -v "${proj}:/projekt" -v "$H\werkzeuge:/werkzeuge:ro" -v "${lauf}:/lauf" praxistest-v2:1 python /werkzeuge/pruefe.py $aufgabe /lauf/pruefbilder 2>&1 | Select-Object -Last 1 | Set-Content (Join-Path $lauf 'pruefung.json') -Encoding utf8
}

function Infrastrukturfehler([string]$lauf) {
    $ende = Get-Content (Join-Path $lauf 'log.jsonl') -ErrorAction SilentlyContinue | Select-Object -Last 1 | ConvertFrom-Json -ErrorAction SilentlyContinue
    return (-not $ende) -or ($ende.grund -eq 'serverfehler')
}

foreach ($eintrag in $reihe) {
    $modell, $aufgabe = $eintrag -split '-'
    $versuch = 1
    while (Test-Path (Join-Path $Ziel "$eintrag-v$versuch")) { $versuch++ }   # nie einen bestehenden Ordner wiederverwenden
    $erster = $versuch
    while ($true) {
        $lauf = Join-Path $Ziel "$eintrag-v$versuch"
        Schreib "$eintrag Versuch $versuch startet"
        $t0 = Get-Date
        if ($modell -eq 'F1') { F1-Lauf $aufgabe $lauf }
        else { & "$H\starte_lauf.ps1" -Modell $modell -Aufgabe $aufgabe -Lauf $lauf -Schritte $Schritte -Minuten $Minuten 2>&1 | Out-File (Join-Path $Ziel "$eintrag-v$versuch.out") -Encoding utf8 }
        Schreib ("$eintrag Versuch $versuch fertig nach {0:N1} min" -f ((Get-Date) - $t0).TotalMinutes)
        if ((Infrastrukturfehler $lauf) -and $versuch -eq $erster) { Schreib "  Infrastrukturfehler, einmal wiederholen (erster Versuch bleibt erhalten)"; $versuch++; continue }
        break
    }
    # Endrender A3 auf der GPU, Modell ist entladen
    if ($aufgabe -eq 'A3' -and (Test-Path (Join-Path $lauf 'projekt\schiff.blend'))) {
        Schreib "  Endrender $eintrag"
        $proj = Join-Path $lauf 'projekt'
        & $Docker run --rm --network none --gpus all -v "${proj}:/projekt" -v "$H\werkzeuge:/werkzeuge:ro" -v "${lauf}:/lauf" praxistest-v2:1 `
            blender --background /projekt/schiff.blend --python /werkzeuge/endrender.py -- /lauf/endrender 2>&1 | Select-Object -Last 3 | ForEach-Object { Schreib "    $_" }
    }
}

# Block 3: Videomaterial (Websites und Spiele als Aufnahme, Raumschiff-Fahrt als Video)
Schreib "Block 3: Videomaterial"
foreach ($lauf in Get-ChildItem $Ziel -Directory) {
    $proj = Join-Path $lauf.FullName 'projekt'
    if (-not (Test-Path "$proj\index.html")) { continue }
    if (Test-Path (Join-Path $lauf.FullName 'video\*.webm')) { continue }
    $mp4dir = Join-Path $lauf.FullName 'video'
    New-Item -ItemType Directory -Force $mp4dir | Out-Null
    & $Docker run --rm --network none -v "${proj}:/projekt:ro" -v "$H\werkzeuge:/werkzeuge:ro" -v "${mp4dir}:/video" praxistest-v2:1 python /werkzeuge/aufnahme.py /video $(if ($lauf.Name -match '-A2-') { 'spiel' } else { 'website' }) 2>&1 | Select-Object -Last 1 | ForEach-Object { Schreib "  $($lauf.Name): $_" }
}
foreach ($fahrt in Get-ChildItem $Ziel -Recurse -Directory -Filter fahrt) {
    $aus = Join-Path $fahrt.Parent.Parent.FullName 'video\raumschiff-fahrt.mp4'
    New-Item -ItemType Directory -Force (Split-Path $aus) | Out-Null
    ffmpeg -hide_banner -loglevel error -y -framerate 24 -i "$($fahrt.FullName)\f_%04d.png" -c:v libx264 -pix_fmt yuv420p -crf 18 $aus
    Schreib "  Fahrt: $aus"
}
Schreib "Block 2 und 3 fertig"


