param([string]$Site=(Split-Path $PSScriptRoot),[string]$Evidence,[string[]]$Pages=@('llc_engine_planetary_system_test.html','index.html','ssiege\index.html','llc_source_test.html','llc_file_source_test.html','llc_engine_shader_test.html'))
$ErrorActionPreference='Stop'
$files=@(Get-ChildItem -LiteralPath $Site -Filter '*.glsl' -File | Select-Object -ExpandProperty FullName)
$files+=@(Get-ChildItem -LiteralPath (Join-Path $Site 'llc_samples_data\llc_solar_system') -Filter '*.png' -File | Select-Object -ExpandProperty FullName)
$files+=Join-Path $Site 'ssiege\llc_solar_system.json'
$manifest=@()
foreach($page in $Pages) {
    $path=Join-Path $Site $page
    $base=[Uri]::new($path)
    $selected=if($page -eq 'llc_file_source_test.html') {@(Join-Path $Site 'llc_samples_data\llc_solar_system\black.png')}elseif($page -in @('index.html','ssiege\index.html')){@($files|Where-Object{[IO.Path]::GetExtension($_) -ne '.png'})}else{$files}
    $tags=@('<!-- LLC local file bytes: begin -->')
    $records=@()
    foreach($file in $selected) {
        $bytes=[IO.File]::ReadAllBytes($file)
        $relative=$base.MakeRelativeUri([Uri]::new($file)).ToString().Replace("Saturn_color.png","saturn_color.png")
        if($page-eq'index.html'){
            $text=([Text.UTF8Encoding]::new($false,$true)).GetString($bytes)
            if(-not[Collections.StructuralComparisons]::StructuralEqualityComparer.Equals($bytes,[Text.Encoding]::UTF8.GetBytes($text))){throw ('Text asset byte mismatch: '+$relative)}
            $records+=ConvertTo-Json -InputObject @($relative,$text) -Compress
        }else{$tags+='<script type="application/octet-stream" data-llc-file="'+$relative+'">'+[Convert]::ToBase64String($bytes)+'</script>'}
        $manifest+=@{page=$page;resource=$relative;bytes=$bytes.Length;sha256=(Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash}
    }
    if($page-eq'index.html'){
        $source='['+($records-join',')+@'
].forEach(([name,text])=>{
const resource=document.createElement("script");resource.type="application/octet-stream";resource.dataset.llcFile=name;
resource.LLCBytes=new TextEncoder().encode(text);document.currentScript.before(resource);
});
'@
        [IO.File]::WriteAllText((Join-Path $Site 'scene-files.js'),$source,[Text.UTF8Encoding]::new($false))
        # profile.js loads these unchanged records through its deferred iframe.
        # $tags+='<script defer src="./scene-files.js?v=text-assets-1"></script>'
    }
    $tags+='<!-- LLC local file bytes: end -->'
    $block=$tags -join "`n"
    $text=[IO.File]::ReadAllText($path)
    $text=[regex]::Replace($text,'(?s)<!-- LLC local file bytes: begin -->.*?<!-- LLC local file bytes: end -->\r?\n?','')
    $text=$text.Replace('<body>',"<body>`n"+$block+"`n")
    if($page -eq 'index.html'){$text=$text.Replace('<body class="profile-home">','<body class="profile-home">'+"`n"+$block+"`n")}
    if($page -eq 'ssiege\index.html'){
        $tableMatch=[regex]::Match($text,'<script[^>]*id="planet-texture-data"[^>]*>(.*?)</script>','Singleline')
        if(-not $tableMatch.Success){throw 'Existing texture table missing'}
        $imageTable=$tableMatch.Groups[1].Value|ConvertFrom-Json
        foreach($pngFile in @($files|Where-Object{[IO.Path]::GetExtension($_) -eq '.png'})){
            $key=[IO.Path]::GetFileName($pngFile).ToLowerInvariant()
            if(-not $imageTable.PSObject.Properties[$key]){$imageTable|Add-Member -NotePropertyName $key -NotePropertyValue ('data:image/png;base64,'+[Convert]::ToBase64String([IO.File]::ReadAllBytes($pngFile)))}
        }
        $json=$imageTable|ConvertTo-Json -Depth 3 -Compress
        $text=$text.Remove($tableMatch.Groups[1].Index,$tableMatch.Groups[1].Length).Insert($tableMatch.Groups[1].Index,$json)
    }
    [IO.File]::WriteAllText($path,$text,[Text.UTF8Encoding]::new($false))
}
if($Evidence) {$manifest | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath $Evidence -Encoding UTF8}
