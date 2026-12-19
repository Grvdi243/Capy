# Depuis la racine, sous Windows PowerShell 5.1 avec les trois voix fr-FR installées
# powershell.exe -NoProfile -File v2/tools/voix.ps1
# Les WAV sont livrés avec le jeu. Le navigateur n'utilise aucun service vocal.
$ErrorActionPreference = 'Stop'
$directory = Join-Path (Split-Path -Parent $PSScriptRoot) 'public/voix-fr'
$encoding = [Console]::OutputEncoding
try {
    [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
    $json = & node.exe (Join-Path $PSScriptRoot 'lines.mjs')
    if ($LASTEXITCODE -ne 0) { throw 'Échec de la lecture des dialogues.' }
    $lines = ($json -join "`n") | ConvertFrom-Json
} finally {
    [Console]::OutputEncoding = $encoding
}
if (!$lines) { throw 'Aucune réplique à enregistrer.' }

# Nom, débit et hauteur. La voix intérieure reste celle du personnage joué.
$roles = @{
    abi      = 'Hortense', 1.03, 1.02
    mbayo    = 'Paul',     1.04, 1.06
    lina     = 'Julie',    1.06, 1.10
    seller   = 'Paul',     0.96, 0.95
    alma     = 'Hortense', 0.94, 0.91
    neo      = 'Paul',     1.00, 1.00
    iris     = 'Julie',    1.01, 1.00
    yara     = 'Hortense', 1.05, 1.10
    malo     = 'Paul',     0.94, 0.88
}
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$engine = [Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType=WindowsRuntime]::new()
try {
    $voices = @{}
    foreach ($voice in [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices) {
        if ($voice.Language -eq 'fr-FR') { $voices[$voice.DisplayName] = $voice }
    }
    $seen = @{}
    foreach ($line in $lines) {
        if ($line.id -notmatch '^[a-z0-9_-][a-z0-9._-]*$' -or $seen[$line.id]) {
            throw "Identifiant incorrect ou en double : $($line.id)"
        }
        $seen[$line.id] = $true
        $name = $roles[$line.profile][0]
        if (!$voices["Microsoft $name"] -or [string]::IsNullOrWhiteSpace($line.t)) {
            throw "Voix ou texte absent pour $($line.id) ($($line.who))."
        }
    }
    # WinRT renvoie IAsyncOperation<SpeechSynthesisStream>. PowerShell 5.1
    # doit spécialiser AsTask<T> avant d'attendre le résultat de la synthèse.
    $asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
        $_.Name -eq 'AsTask' -and $_.GetParameters().Length -eq 1 -and $_.GetGenericArguments().Length -eq 1
    } | Select-Object -First 1
    $read = $asTask.MakeGenericMethod([Windows.Media.SpeechSynthesis.SpeechSynthesisStream, Windows.Media.SpeechSynthesis, ContentType=WindowsRuntime])
    [void][IO.Directory]::CreateDirectory($directory)
    $size = 0
    foreach ($line in $lines) {
        $name, $rate, $pitch = $roles[$line.profile]
        if ($line.who -eq 'narrator') { $rate -= 0.03 }
        if ($line.id -eq 'slowly') { $rate = 0.74 }
        $engine.Voice = $voices["Microsoft $name"]
        $engine.Options.SpeakingRate = $rate
        $engine.Options.AudioPitch = $pitch
        $request = $engine.SynthesizeTextToStreamAsync($line.t)
        $speech = $read.Invoke($null, @($request)).GetAwaiter().GetResult()
        $stream = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($speech)
        $memory = [IO.MemoryStream]::new()
        try {
            $stream.CopyTo($memory)
            $wav = $memory.ToArray()
            if ($wav.Length -le 46 -or [Text.Encoding]::ASCII.GetString($wav, 8, 4) -ne 'WAVE') {
                throw "Piste WAV invalide : $($line.id)"
            }
            [IO.File]::WriteAllBytes((Join-Path $directory "$($line.id).wav"), $wav)
            $size += $wav.Length
        } finally {
            $stream.Dispose()
            $memory.Dispose()
        }
    }
    '{0} pistes en français, {1:N2} Mio' -f $seen.Count, ($size / 1MB)
} finally {
    $engine.Dispose()
}
