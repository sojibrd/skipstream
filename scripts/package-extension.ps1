# package-extension.ps1 — builds the ZIP to upload to the Chrome Web Store.
# Usage, from anywhere in the repo:  .\scripts\package-extension.ps1
#
# The ZIP holds the contents of extension/ (the extension root) and nothing
# else, with manifest.json at the top of the ZIP as the store requires. There
# is no file list to keep in step: a file is shipped exactly when it lives in
# extension/. The ZIP goes to dist/, which git ignores.

$ErrorActionPreference = 'Stop'
$repo = Split-Path $PSScriptRoot -Parent
$extension = Join-Path $repo 'extension'
$dist = Join-Path $repo 'dist'

$manifestPath = Join-Path $extension 'manifest.json'
if (-not (Test-Path $manifestPath)) { throw "No manifest.json in $extension; nothing was packed." }
$version = (Get-Content $manifestPath -Raw | ConvertFrom-Json).version

New-Item -ItemType Directory -Force $dist | Out-Null
$output = Join-Path $dist "skipstream-v$version.zip"
if (Test-Path $output) { Remove-Item $output }

# Compress-Archive in Windows PowerShell 5.1 writes "popup\popup.js" with a
# backslash; ZIP paths must use "/", so the entries are written by hand.
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::Open($output, 'Create')
try {
  foreach ($file in (Get-ChildItem $extension -File -Recurse)) {
    $entry = $file.FullName.Substring($extension.Length + 1).Replace('\', '/')
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $file.FullName, $entry, 'Optimal') | Out-Null
  }
} finally {
  $zip.Dispose()
}
$sizeKb = [math]::Round((Get-Item $output).Length / 1KB, 1)
Write-Output "Packaged: dist/skipstream-v$version.zip ($sizeKb KB)"
