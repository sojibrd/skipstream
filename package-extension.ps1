# package-extension.ps1 — builds the ZIP to upload to the Chrome Web Store.
# Usage (from the project root):  .\package-extension.ps1
#
# Only the files Chrome needs are packed. Anything not listed here (.git,
# .claude, README.md, CHROMEWEBSTORE.md, this script) stays out by default.

$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

$include = @('manifest.json', 'background.js', 'skipper.js', 'content.js', 'popup', 'icons')

foreach ($item in $include) {
  if (-not (Test-Path $item)) { throw "Missing $item; nothing was packed." }
}

$version = (Get-Content manifest.json -Raw | ConvertFrom-Json).version
$output = "skipstream-v$version.zip"
if (Test-Path $output) { Remove-Item $output }

# Compress-Archive in Windows PowerShell 5.1 writes "popup\popup.js" with a
# backslash; ZIP paths must use "/", so the entries are written by hand.
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
$root = (Get-Location).Path
$zip = [System.IO.Compression.ZipFile]::Open((Join-Path $root $output), 'Create')
try {
  # Files are taken as named; only folders are searched. A recursive search
  # over the whole list would also match same-named files deeper in the
  # tree, such as node_modules/**/background.js.
  $files = foreach ($item in $include) {
    if (Test-Path $item -PathType Container) { Get-ChildItem $item -File -Recurse } else { Get-Item $item }
  }
  foreach ($file in $files) {
    $entry = $file.FullName.Substring($root.Length + 1).Replace('\', '/')
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $file.FullName, $entry, 'Optimal') | Out-Null
  }
} finally {
  $zip.Dispose()
}
$sizeKb = [math]::Round((Get-Item $output).Length / 1KB, 1)
Write-Output "Packaged: $output ($sizeKb KB)"
