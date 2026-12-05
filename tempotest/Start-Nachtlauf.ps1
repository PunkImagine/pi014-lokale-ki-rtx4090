<#
  PI-014 Nachtlauf. PunkImagine startet das vor dem Schlafengehen:
      powershell -ExecutionPolicy Bypass -File <repo>\nacht\Start-Nachtlauf.ps1
  Optional: -Block 1 (Standard), -Kurz (Probelauf mit wenigen Wiederholungen), -OhnePruefung (nur fuer Tests tagsueber).

  Was es tut:
   1. Vorpruefung. Bricht ab statt falsch zu messen. Schliesst keine fremden Programme.
   2. Haelt den PC wach (nur solange das Skript laeuft, Energieplan bleibt unveraendert).
   3. Beendet Cassian (ueber seinen eigenen Weg) und Ollama, falls sie laufen.
   4. Block 1: Tempotest, ein Modell nach dem anderen, nvidia-smi jede Sekunde mit.
   5. Startet Ollama und Cassian wieder, wenn sie vorher liefen, und schreibt den Morgenbericht.
#>
param(
    [int]$Block = 1,
    [switch]$Kurz,
    [switch]$OhnePruefung,
    [string[]]$Nur,
    [string]$Ordner   # z. B. 'zweite-chance': eigener Ablageordner, nie gewertet
)
$ErrorActionPreference = 'Continue'
$Root    = '<stack>'
$Datum   = Get-Date -Format 'yyyy-MM-dd'
$Erg     = Join-Path $Root "praxistests-v2\ergebnisse\$Datum"
$Roh     = Join-Path $Erg ($(if ($Ordner) { $Ordner } elseif ($Kurz) { 'probelauf' } elseif ($Block -eq 2) { 'block2' } else { 'block1' }))
New-Item -ItemType Directory -Force $Roh | Out-Null
$Bericht = Join-Path $Erg ("NACHTLAUF_{0}_block{1}{2}.md" -f $Datum, $Block, $(if ($Ordner) { "_$Ordner" } elseif ($Kurz) { '_probelauf' } else { '' }))
$Py      = '<stack>\.venv\Scripts\python.exe'
$Test    = Join-Path $Root 'praxistests-v2\nacht\tempotest\servertest.py'
$Log     = Join-Path $Roh 'ablauf.log'

function Schreib([string]$t) { $z = "{0}  {1}" -f (Get-Date -Format 'HH:mm:ss'), $t; $z | Tee-Object -FilePath $Log -Append }

# ---------- Modelle und Laufzeiten ----------
$PrismNeu = Join-Path $Root '01_Runtime\prism-b12232-cuda12.4'
$PrismAlt = '<stack>\tools\prism'
$Llama    = Join-Path $Root '01_Runtime\llama.cpp-b12939-cuda12.4'
$M = @{
    BonsaiPTQ = '<modelle>\bonsai\Ternary-Bonsai-2-27B-PTQ1_0.gguf'
    BonsaiPQ2 = '<modelle>\bonsai\Ternary-Bonsai-2-27B-PQ2_0.gguf'
    Qwen27    = '<modelle>\ollama\blobs\sha256-f5f1dd8920d417aac2718b0bda3403da274301efdd6760b4f0f4b864ff2ad57d'
    FlashNext = '<modelle>\strata\models\IQ3_S\Qwen3.8-Flash-Next-GSQ-RCO-IQ3_S-00001-of-00002.gguf'
    Inkling   = '<modelle>\inkling2mini\Inkling-2-Mini-IQ4_NL.gguf'
}
$Basis = @('-ngl','99','-fa','on','-ub','1024')
# Zeilen des Tempotests. T5 (Bonsai mit Trick) und T8 (Inkling mit Trick) entfallen, Begruendung in SETUP-AUDIT.md.
$Zeilen = @(
    @{ id='R1-Bonsai'; text='Bonsai PTQ1_0, alter Prism-Build wie Runde 1'; rt=$PrismAlt; m=$M.BonsaiPTQ; extra=@();                          bench=$true }
    @{ id='T1'; text='Bonsai 2 27B PTQ1_0';                      rt=$PrismNeu; m=$M.BonsaiPTQ; extra=@();                                  bench=$true }
    @{ id='T2'; text='Bonsai 2 27B PQ2_0';                       rt=$PrismNeu; m=$M.BonsaiPQ2; extra=@();                                  bench=$true }
    @{ id='T3'; text='Qwen3.8 27B Q4_K_M';                       rt=$Llama;    m=$M.Qwen27;    extra=@();                                  bench=$true }
    @{ id='T4'; text='Qwen3.8 27B Q4_K_M mit MTP (mit Trick)';   rt=$Llama;    m=$M.Qwen27;    extra=@('--spec-type','draft-mtp');         bench=$false }
    @{ id='T6'; text='Qwen3.8-Flash-Next IQ3_S, 34 MoE-Schichten auf der CPU'; rt=$Llama; m=$M.FlashNext; extra=@('-ncmoe','34');           bench=$true }
    @{ id='T7'; text='Inkling 2 Mini IQ4_NL';                    rt=$Llama;    m=$M.Inkling;   extra=@();                                  bench=$true }
)
$Reps = if ($Kurz) { 1 } else { 5 }

# ---------- Wach halten ----------
Add-Type -Namespace PI -Name Wach -MemberDefinition '[DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint f);'
[void][PI.Wach]::SetThreadExecutionState([uint32]2147483651)   # ES_CONTINUOUS | ES_SYSTEM_REQUIRED | ES_DISPLAY_REQUIRED

Schreib "Nachtlauf Block $Block gestartet$(if ($Kurz) { ' (Probelauf)' })"

# ---------- Vorpruefung ----------
$Stoerer = 'chrome','EpicGamesLauncher','EpicWebHelper','steam','steamwebhelper','obs64','obs32','wallpaper64','wallpaper32','EADesktop','EALauncher','blender','UnrealEditor','Unity','Godot','Resolve','vlc','Teams','ms-teams','Discord'
$laufen = Get-Process -ErrorAction SilentlyContinue | Where-Object { $Stoerer -contains $_.ProcessName } | Select-Object -ExpandProperty ProcessName -Unique
$fremdLlama = Get-Process llama-server, llama-bench -ErrorAction SilentlyContinue
if (-not $OhnePruefung) {
    $fehler = @()
    if ($laufen)     { $fehler += "Bitte schliessen: $($laufen -join ', ')" }
    if ($fremdLlama) { $fehler += 'Es laeuft schon ein llama-server oder llama-bench (andere Sitzung?). Nicht gestoppt.' }
    if ($fehler) {
        Schreib 'ABBRUCH in der Vorpruefung:'; $fehler | ForEach-Object { Schreib "  $_" }
        "# Nachtlauf $Datum - abgebrochen`n`n" + ($fehler -join "`n") | Set-Content $Bericht -Encoding utf8
        [void][PI.Wach]::SetThreadExecutionState([uint32]2147483648); exit 2
    }
}

# Cassian und Ollama
$CassianLief = [bool](Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'assistant-desktop\.exe|-m core\.assistant|core\\assistant\\service' })
if ($CassianLief) {
    Schreib 'Cassian laeuft, beende ueber tools\assistant.cmd quit'
    & cmd /c '<studio>\02_Software\PersonalAssistant\tools\assistant.cmd quit' 2>&1 | ForEach-Object { Schreib "  $_" }
    Start-Sleep 20
}
$OllamaLief = [bool](Get-Process ollama -ErrorAction SilentlyContinue)
if ($OllamaLief) {
    Schreib 'Ollama laeuft, entlade Modelle und beende'
    try { (Invoke-RestMethod http://127.0.0.1:11434/api/ps -TimeoutSec 5).models | ForEach-Object { Invoke-RestMethod http://127.0.0.1:11434/api/generate -Method Post -Body (@{ model=$_.name; keep_alive=0 } | ConvertTo-Json) -TimeoutSec 60 | Out-Null } } catch {}
    Get-Process ollama -ErrorAction SilentlyContinue | Stop-Process
    Start-Sleep 5
}

# Leerlaufregel: 60 s lang CPU und GPU im Mittel unter 15 %, Hintergrund-VRAM unter 4 GiB
$cpu = @(); $gpu = @(); $vram = @()
for ($i = 0; $i -lt 12; $i++) {
    $cpu  += (Get-CimInstance Win32_Processor | Measure-Object LoadPercentage -Average).Average
    $s = (nvidia-smi --query-gpu=utilization.gpu,memory.used --format=csv,noheader,nounits) -split ','
    $gpu += [double]$s[0]; $vram += [double]$s[1]
    Start-Sleep 5
}
$leer = [pscustomobject]@{ cpu=[math]::Round(($cpu | Measure-Object -Average).Average,1); gpu=[math]::Round(($gpu | Measure-Object -Average).Average,1); vram_mib=($vram | Measure-Object -Maximum).Maximum }
Schreib "Leerlauf: CPU $($leer.cpu) %, GPU $($leer.gpu) %, VRAM $($leer.vram_mib) MiB"
if (-not $OhnePruefung -and ($leer.cpu -ge 15 -or $leer.gpu -ge 15 -or $leer.vram_mib -ge 4096)) {
    Schreib 'ABBRUCH: Rechner nicht im Leerlauf (Regel aus dem F16-Retest).'
    "# Nachtlauf $Datum - abgebrochen`n`nRechner nicht im Leerlauf: CPU $($leer.cpu) %, GPU $($leer.gpu) %, VRAM $($leer.vram_mib) MiB." | Set-Content $Bericht -Encoding utf8
    $abbruch = $true
}

# Rechnerzustand festhalten
nvidia-smi -q | Set-Content (Join-Path $Roh 'nvidia-smi-q.txt') -Encoding utf8
Get-Process | Sort-Object CPU -Descending | Select-Object -First 40 Name, Id, CPU, WorkingSet64 | Export-Csv (Join-Path $Roh 'prozesse.csv') -NoTypeInformation -Encoding utf8

# nvidia-smi jede Sekunde mitschreiben
$smi = Start-Process nvidia-smi -ArgumentList '--query-gpu=timestamp,clocks.sm,clocks.mem,temperature.gpu,power.draw,utilization.gpu,memory.used','--format=csv','-l','1','-f',(Join-Path $Roh 'nvidia-smi.csv') -WindowStyle Hidden -PassThru

$ergebnisse = @()
if (-not $abbruch -and $Block -eq 2) {
    Schreib 'Block 2 und 3: Bauauftraege und Videomaterial'
    $nb = @{ Ziel = $Roh }; if ($Nur) { $nb.Nur = $Nur }
    & (Join-Path $Root 'praxistests-v2\harness\nacht_block2.ps1') @nb 2>&1 | ForEach-Object { Add-Content $Log $_ }
}
elseif (-not $abbruch) {
    foreach ($z in $Zeilen) {
        $exe = Join-Path $z.rt 'llama-server.exe'
        Schreib "$($z.id) $($z.text): Server-Messung"
        $sa = @($Test, '--name', $z.id, '--out', $Roh, '--server', $exe, '--reps', $Reps, '--n-predict', '1024', '--ttft32k', '--', '-m', $z.m) + $Basis + $z.extra
        if ($z.id -ne 'T7') { $sa += @('-c', '36864') } else { $sa += @('-c', '65536') }
        & $Py @sa 2>&1 | ForEach-Object { Add-Content $Log $_ }
        if ($z.bench) {
            Schreib "$($z.id): llama-bench"
            $b = @('-m', $z.m, '-ngl', '99', '-fa', '1', '-ub', '1024', '-p', '512,4096', '-n', '128,1024', '-r', $Reps, '-o', 'json') + ($z.extra | Where-Object { $_ -ne '--spec-type' -and $_ -ne 'draft-mtp' })
            if ($z.extra -contains '-ncmoe') { $b = @('-m', $z.m, '-ngl', '99', '-ncmoe', '34', '-fa', '1', '-ub', '1024', '-p', '512,4096', '-n', '128,1024', '-r', $Reps, '-o', 'json') }
            & (Join-Path $z.rt 'llama-bench.exe') @b 2>(Join-Path $Roh "$($z.id).bench.err") | Set-Content (Join-Path $Roh "$($z.id).bench.json") -Encoding utf8
        }
        # VRAM-Rueckgang pruefen
        Start-Sleep 5
        $v = [double]((nvidia-smi --query-gpu=memory.used --format=csv,noheader,nounits).Trim())
        Schreib "$($z.id): VRAM nach dem Entladen $v MiB"
        $sumf = Join-Path $Roh "$($z.id).summary.json"
        $ergebnisse += [pscustomobject]@{ id=$z.id; text=$z.text; summary=$(if (Test-Path $sumf) { Get-Content $sumf -Raw | ConvertFrom-Json } else { $null }); vram_danach=$v }
    }

    # Runde-1-Nachbau ueber Ollama (wie Runde 1 gemessen: Qwen ueber Ollama)
    Schreib 'R1-Qwen: Ollama wie Runde 1'
    & '<stack>\scripts\Start-Ollama.ps1' 2>&1 | ForEach-Object { Add-Content $Log $_ }
    Start-Sleep 8
    $olRows = @()
    for ($i = 0; $i -lt [Math]::Max(3, $Reps); $i++) {
        try {
            $r = Invoke-RestMethod http://127.0.0.1:11434/api/generate -Method Post -TimeoutSec 900 -Body (@{ model='qwen3.8:27b-q4_K_M'; prompt='Write a long, detailed explanation of how hash maps work, with examples.'; stream=$false; think=$false; options=@{ num_predict=1024; temperature=0.6; seed=1234; num_ctx=8192 } } | ConvertTo-Json -Depth 4)
            $olRows += [pscustomobject]@{ rep=$i; eval_count=$r.eval_count; tg_tps=[math]::Round($r.eval_count / ($r.eval_duration / 1e9), 2) }
        } catch { Schreib "  Ollama-Fehler: $($_.Exception.Message)" }
    }
    $olRows | Export-Csv (Join-Path $Roh 'R1-Qwen-ollama.csv') -NoTypeInformation -Encoding utf8
    try { Invoke-RestMethod http://127.0.0.1:11434/api/generate -Method Post -Body (@{ model='qwen3.8:27b-q4_K_M'; keep_alive=0 } | ConvertTo-Json) | Out-Null } catch {}
    Get-Process ollama -ErrorAction SilentlyContinue | Stop-Process
}

Stop-Process -Id $smi.Id -ErrorAction SilentlyContinue

# ---------- Zuruecksetzen ----------
if ($OllamaLief) {
    Schreib 'Ollama wieder starten'
    Start-Process (Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\Startup\Ollama.lnk')
}
if ($CassianLief) {
    Schreib 'Cassian wieder starten'
    & cmd /c '<studio>\02_Software\PersonalAssistant\tools\autostart.cmd run' 2>&1 | ForEach-Object { Schreib "  $_" }
}
[void][PI.Wach]::SetThreadExecutionState([uint32]2147483648)

# ---------- Morgenbericht ----------
$md = @("# Nachtlauf $Datum$(if ($Kurz) { ' (Probelauf)' })", '', "Block $Block, Rohdaten unter ``$Roh``.", '',
        "Leerlauf vor dem Start: CPU $($leer.cpu) %, GPU $($leer.gpu) %, VRAM $($leer.vram_mib) MiB.", '',
        '| Zeile | Modell | Code tok/s (Median) | Text tok/s (Median) | Annahme Code/Text | 32K: Wartezeit erstes Token | Fehler |', '|---|---|---:|---:|---:|---:|---|')
foreach ($e in $ergebnisse) {
    $s = $e.summary
    if ($s) {
        $acc = if ($s.accept_code) { "{0} / {1}" -f $s.accept_code.median, $s.accept_erklaer.median } else { '-' }
        $md += "| $($e.id) | $($e.text) | $($s.tg_code.median) | $($s.tg_erklaer.median) | $acc | $($s.ttft32k.ttft_s) s bei $($s.ttft32k.prompt_tokens) Tok | $($s.error) |"
    } else { $md += "| $($e.id) | $($e.text) | - | - | - | - | keine Zusammenfassung |" }
}
if ($olRows) { $md += ''; $md += "Runde-1-Nachbau Qwen ueber Ollama: Median $([math]::Round((($olRows.tg_tps | Sort-Object)[[int][math]::Floor($olRows.Count/2)]),2)) tok/s." }
$md += ''; $md += "Ablauf: ``$Log``. Auswertung und Vergleich mit Runde 1 folgen in TEMPOTEST.md."
$md | Set-Content $Bericht -Encoding utf8
Schreib "Fertig. Bericht: $Bericht"




