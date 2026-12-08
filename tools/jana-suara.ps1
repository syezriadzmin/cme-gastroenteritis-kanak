# Jana suara latar CME menggunakan ElevenLabs (Windows PowerShell)
# 1. Simpan API key ElevenLabs dalam fail: Documents\cme-voice\elevenlabs-key.txt
# 2. Jalankan: powershell -ExecutionPolicy Bypass -File jana-suara.ps1 [-VoiceId <id>]
param(
  [string]$VoiceId = "EXAVITQu4vr4xnSDxMaL",
  [string]$Model = "eleven_multilingual_v2",
  [string]$Dir = "$env:USERPROFILE\Documents\cme-voice"
)
$ErrorActionPreference = "Stop"
$keyFile = Join-Path $Dir "elevenlabs-key.txt"
if (!(Test-Path $keyFile)) { throw "Tiada fail API key: $keyFile" }
$key = (Get-Content $keyFile -Raw).Trim()
$items = Get-Content (Join-Path $Dir "narasi.json") -Raw -Encoding UTF8 | ConvertFrom-Json
$outDir = Join-Path $Dir "audio"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
foreach ($it in $items) {
  $out = Join-Path $outDir ($it.id + ".mp3")
  if (Test-Path $out) { Write-Host "Ada: $($it.id)"; continue }
  $body = @{ text = $it.text; model_id = $Model; language_code = "ms";
             voice_settings = @{ stability = 0.5; similarity_boost = 0.75; speed = 0.95 } } | ConvertTo-Json -Depth 4
  $bytes = [System.Text.Encoding]::UTF8.GetBytes($body)
  Invoke-RestMethod -Method Post -Uri "https://api.elevenlabs.io/v1/text-to-speech/$VoiceId`?output_format=mp3_44100_128" `
    -Headers @{ "xi-api-key" = $key; "Accept" = "audio/mpeg" } -ContentType "application/json; charset=utf-8" -Body $bytes -OutFile $out
  Write-Host "Siap: $($it.id)"
}
Write-Host "Selesai. Fail dalam $outDir"
