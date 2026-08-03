$files = Get-ChildItem -Path 'C:\Ownbuilt\Arix\src\renderer\src\modules' -Recurse -Filter '*.tsx'
$classNames = @()
foreach ($file in $files) {
    $content = Get-Content $file.FullName -Raw
    $matches = [regex]::Matches($content, 'className="([^"]*)"')
    foreach ($m in $matches) {
        $parts = $m.Groups[1].Value -split '\s+'
        foreach ($p in $parts) {
            if ($p -ne '') { $classNames += $p }
        }
    }
    $matches = [regex]::Matches($content, 'className={`([^`]*)`}')
    foreach ($m in $matches) {
        $parts = $m.Groups[1].Value -split '\s+'
        foreach ($p in $parts) {
            if ($p -ne '') { $classNames += $p }
        }
    }
    $matches = [regex]::Matches($content, 'class="([^"]*)"')
    foreach ($m in $matches) {
        $parts = $m.Groups[1].Value -split '\s+'
        foreach ($p in $parts) {
            if ($p -ne '') { $classNames += $p }
        }
    }
}
$classNames | Sort-Object -Unique