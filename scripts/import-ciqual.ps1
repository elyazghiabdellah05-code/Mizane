param(
  [string]$XmlDir = '',
  [string]$OutFile = 'src\data\ciqual.json'
)

$ErrorActionPreference = 'Stop'

function Find-CiqualDir {
  param([string]$StartDir)
  if ($StartDir -and (Test-Path $StartDir)) {
    $alim = Get-ChildItem -Path $StartDir -Recurse -Filter 'alim_*.xml' -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($alim) { return $alim.DirectoryName }
  }
  $dl = Join-Path $HOME 'Downloads'
  if (Test-Path $dl) {
    $alim = Get-ChildItem -Path $dl -Recurse -Filter 'alim_*.xml' -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($alim) { return $alim.DirectoryName }
  }
  return $null
}

$dir = Find-CiqualDir -StartDir $XmlDir
if (-not $dir) {
  Write-Host 'Could not find alim_*.xml.' -ForegroundColor Yellow
  Write-Host 'Download the CIQUAL 2025 XML archive from https://doi.org/10.57745/RDMHWY, unzip it, then run:'
  Write-Host '  .\scripts\import-ciqual.ps1 -XmlDir "C:\path\to\unzipped-xml"'
  exit 1
}

$alimFile = Get-ChildItem -Path $dir -Filter 'alim_*.xml' | Where-Object { $_.Name -notmatch 'alim_grp' } | Select-Object -First 1
$constFile = Get-ChildItem -Path $dir -Filter 'const_*.xml' | Select-Object -First 1
$compoFile = Get-ChildItem -Path $dir -Filter 'compo_*.xml' | Select-Object -First 1

if (-not $alimFile -or -not $constFile -or -not $compoFile) {
  throw "Missing one of alim_*.xml, const_*.xml, compo_*.xml in $dir"
}

Write-Host "Reading XML from: $dir" -ForegroundColor Cyan

function Load-Xml([string]$Path) {
  $doc = [System.Xml.XmlDocument]::new()
  $doc.Load($Path)
  return $doc
}

function Parse-Val([string]$Raw) {
  if ([string]::IsNullOrWhiteSpace($Raw)) { return $null }
  $s = $Raw.Trim().ToLowerInvariant() -replace ',', '.' -replace '\s+', ''
  if ($s -eq '-' -or $s -eq 'na') { return $null }
  if ($s -eq 'traces' -or $s.StartsWith('<')) { return 0 }
  $num = 0.0
  if ([double]::TryParse($s, [System.Globalization.NumberStyles]::Float, [System.Globalization.CultureInfo]::InvariantCulture, [ref]$num)) {
    return $num
  }
  return $null
}

function Escape-JsonStr([string]$s) {
  $s = $s -replace '\\', '\\\\'
  $s = $s -replace '"', '\"'
  $s = $s -replace "`r", ''
  $s = $s -replace "[\n\t]", ' '
  $s = $s -replace '[\x00-\x1F]', ''
  return "`"$s`""
}

function Format-JsonNum($v, [int]$digits = 2) {
  if ($null -eq $v) { return 'null' }
  $r = [math]::Round([double]$v, $digits)
  return $r.ToString([System.Globalization.CultureInfo]::InvariantCulture)
}

# 1. Detect constituent codes dynamically
$constDoc = Load-Xml $constFile.FullName
$patterns = [ordered]@{
  kcal    = '1169.*kcal|kcal/100'
  protein = '^prot\u00e9ines,.*jones|^prot\u00e9ines,'
  carbs   = '^glucides\s*\(g/100'
  fat     = '^lipides\s*\(g/100'
  sugar   = '^sucres\s*\(g/100'
  salt    = '^sel chlorure de sodium\s*\(g/100'
  fiber   = '^fibres alimentaires\s*\(g/100'
}
$codeMap = @{}
$codeToKey = @{}

foreach ($node in $constDoc.DocumentElement.ChildNodes) {
  $code = "$($node.const_code)".Trim()
  $nameFr = "$($node.const_nom_fr)".Trim()
  if (-not $code -or -not $nameFr) { continue }
  foreach ($key in $patterns.Keys) {
    if ($codeMap.ContainsKey($key)) { continue }
    if ($nameFr -imatch $patterns[$key]) {
      $codeMap[$key] = $code
      $codeToKey[$code] = $key
      Write-Host ("  {0,-8} -> code {1,-6} ({2})" -f $key, $code, $nameFr) -ForegroundColor DarkGray
    }
  }
}

if (-not $codeMap.ContainsKey('kcal')) {
  Write-Host 'Could not auto-detect kcal constituent code. First 15 constituents:' -ForegroundColor Yellow
  $constDoc.DocumentElement.ChildNodes | Select-Object -First 15 | ForEach-Object {
    Write-Host "  $($_.const_code): $($_.const_nom_fr)"
  }
  exit 1
}

# 2. Load food names
$alimDoc = Load-Xml $alimFile.FullName
$foods = @{}
$order = New-Object System.Collections.Generic.List[string]
foreach ($node in $alimDoc.DocumentElement.ChildNodes) {
  $id = "$($node.alim_code)".Trim()
  $name = "$($node.alim_nom_fr)".Trim()
  if (-not $id -or -not $name) { continue }
  $foods[$id] = @{
    name = $name
    kcal = $null; protein = $null; carbs = $null; fat = $null; sugar = $null; salt = $null; fiber = $null
  }
  $order.Add($id)
}

# 3. Load composition values
$compoDoc = Load-Xml $compoFile.FullName
foreach ($node in $compoDoc.DocumentElement.ChildNodes) {
  $cCode = "$($node.const_code)".Trim()
  if (-not $codeToKey.ContainsKey($cCode)) { continue }
  $aCode = "$($node.alim_code)".Trim()
  if (-not $foods.ContainsKey($aCode)) { continue }
  $key = $codeToKey[$cCode]
  $foods[$aCode][$key] = Parse-Val "$($node.teneur)"
}

# 4. Write compact JSON rows
$rows = New-Object System.Collections.Generic.List[string]
foreach ($id in $order) {
  $f = $foods[$id]
  if ($null -eq $f.kcal) { continue }
  $row = '[' + (Escape-JsonStr $id) + ',' + (Escape-JsonStr $f.name) + ',' +
    (Format-JsonNum $f.kcal 0) + ',' +
    (Format-JsonNum $f.protein 1) + ',' +
    (Format-JsonNum $f.carbs 1) + ',' +
    (Format-JsonNum $f.fat 1) + ',' +
    (Format-JsonNum $f.sugar 1) + ',' +
    (Format-JsonNum $f.salt 2) + ',' +
    (Format-JsonNum $f.fiber 1) + ']'
  $rows.Add($row)
}

$outFull = if ([System.IO.Path]::IsPathRooted($OutFile)) { $OutFile } else { Join-Path (Get-Location).Path $OutFile }
$outDir = Split-Path -Path $outFull -Parent
if ($outDir -and -not (Test-Path $outDir)) { New-Item -ItemType Directory -Force -Path $outDir | Out-Null }
$utf8NoBom = [System.Text.UTF8Encoding]::new($false)
[System.IO.File]::WriteAllText($outFull, "[$($rows -join ',')]", $utf8NoBom)

$sizeKb = [math]::Round((Get-Item $outFull).Length / 1024, 1)
Write-Host ("DONE: wrote {0} CIQUAL foods to {1} ({2} KB)" -f $rows.Count, $OutFile, $sizeKb) -ForegroundColor Green
Write-Host "Sample:" -ForegroundColor Cyan
$rows | Select-Object -First 3 | ForEach-Object { Write-Host "  $_" }