# Jana suara latar CME menggunakan ElevenLabs (Windows PowerShell)
# 1. Simpan API key ElevenLabs (bermula sk_) dalam elevenlabs-key.txt, dalam folder yang sama dengan skrip ini dan narasi.json
# 2. Jalankan: powershell -ExecutionPolicy Bypass -File jana-suara.ps1 [-VoiceId <id>] [-Model <model>] [-LanguageCode ms] [-Out audio] [-Only A1,B2]
#    Senarai suara: powershell -ExecutionPolicy Bypass -File jana-suara.ps1 -ListVoices
param(
  [string]$VoiceId = "EXAVITQu4vr4xnSDxMaL",
  [string]$Model = "eleven_multilingual_v2",
  [string]$LanguageCode = "",
  [string]$Out = "audio",
  [string[]]$Only = @(),
  [switch]$ListVoices,
  [switch]$Force,
  [string]$Dir = $PSScriptRoot
)
$ErrorActionPreference = "Stop"
$keyFile = Join-Path $Dir "elevenlabs-key.txt"
if (!(Test-Path $keyFile)) { throw "Tiada fail API key: $keyFile" }
$key = (Get-Content $keyFile -Raw).Trim()
$h = @{ "xi-api-key" = $key }
if ($ListVoices) {
  (Invoke-RestMethod -Uri "https://api.elevenlabs.io/v1/voices" -Headers $h).voices |
    Select-Object name, voice_id, category | Format-Table -AutoSize
  return
}
$items = Get-Content (Join-Path $Dir "narasi.json") -Raw -Encoding UTF8 | ConvertFrom-Json
if ($Only.Count) { $items = $items | Where-Object { $Only -contains $_.id } }
$outDir = Join-Path $Dir $Out
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
foreach ($it in $items) {
  $file = Join-Path $outDir ($it.id + ".mp3")
  if ((Test-Path $file) -and -not $Force) { Write-Host "Ada: $($it.id)"; continue }
  $req = @{ text = $it.text; model_id = $Model;
            voice_settings = @{ stability = 0.5; similarity_boost = 0.8; speed = 0.95 } }
  if ($LanguageCode) { $req.language_code = $LanguageCode }
  $bytes = [System.Text.Encoding]::UTF8.GetBytes(($req | ConvertTo-Json -Depth 4))
  Invoke-RestMethod -Method Post -Uri "https://api.elevenlabs.io/v1/text-to-speech/$VoiceId`?output_format=mp3_44100_128" `
    -Headers ($h + @{ "Accept" = "audio/mpeg" }) -ContentType "application/json; charset=utf-8" -Body $bytes -OutFile $file
  Write-Host "Siap: $($it.id)"
}
Write-Host "Selesai. Fail dalam $outDir"
