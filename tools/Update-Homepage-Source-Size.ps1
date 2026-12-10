param([string]$Site=(Split-Path $PSScriptRoot),[string]$Output)
$ErrorActionPreference='Stop'
$page=Join-Path $Site 'index.html';$html=[IO.File]::ReadAllText($page)
$paths=[Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase);$null=$paths.Add($page)
[regex]::Matches($html,'<script\b[^>]*\bsrc="([^"]+)"')|ForEach-Object{$null=$paths.Add([IO.Path]::GetFullPath((Join-Path $Site $_.Groups[1].Value.Split('?')[0])))}
[regex]::Matches($html,'<link\b[^>]*>')|Where-Object{$_.Value-match'rel="stylesheet"'}|ForEach-Object{$match=[regex]::Match($_.Value,'href="([^"]+)"');$null=$paths.Add([IO.Path]::GetFullPath((Join-Path $Site $match.Groups[1].Value.Split('?')[0])))}
$total=($paths|Get-Item|Measure-Object -Property Length -Sum).Sum
$types=@{};@('html','js','css')|ForEach-Object{$kind=$_;$types[$kind]=[long]($paths|Get-Item|Where-Object {$_.Extension-eq('.'+$kind)}|Measure-Object -Property Length -Sum).Sum}
$profile=Join-Path $Site 'profile.js';$source=[IO.File]::ReadAllText($profile)
$source=[regex]::Replace($source,'const homepageSourceSnapshot = \{bytes: \d+, count: \d+(?:, types: \{html: \d+, js: \d+, css: \d+\})?\};',('const homepageSourceSnapshot = {bytes: '+$total+', count: '+$paths.Count+', types: {html: '+$types.html+', js: '+$types.js+', css: '+$types.css+'}};'))
[IO.File]::WriteAllText($profile,$source,[Text.UTF8Encoding]::new($false))
$readback=($paths|Get-Item|Measure-Object -Property Length -Sum).Sum
if($readback-ne$total){throw 'Snapshot changed the measured byte total; repeat measurement'}
if($Output){
    $files=@($paths|ForEach-Object{$file=Get-Item -LiteralPath $_;[pscustomobject]@{path=$file.FullName;bytes=$file.Length;sha256=(Get-FileHash -LiteralPath $_).Hash}})
    [pscustomobject]@{site=$Site;bytes=$readback;count=$paths.Count;types=$types;files=$files}|ConvertTo-Json -Depth 5|Set-Content -LiteralPath $Output -Encoding UTF8
}
Write-Output ('Verified source snapshot: '+$readback+' bytes / '+$paths.Count+' files')
