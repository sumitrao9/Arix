$files = Get-ChildItem -Path 'C:\Ownbuilt\Arix\src\renderer\src\modules' -Recurse -Filter '*.tsx'
$classNames = @{}
foreach ($file in $files) {
    $content = Get-Content $file.FullName -Raw
    $matches = [regex]::Matches($content, 'className="([^"]*)"')
    foreach ($m in $matches) {
        $parts = $m.Groups[1].Value -split '\s+'
        foreach ($p in $parts) {
            if ($p -ne '') { $classNames[$p] = $file.Name }
        }
    }
    $matches = [regex]::Matches($content, 'className={`([^`]*)`}')
    foreach ($m in $matches) {
        $val = $m.Groups[1].Value
        $val = [regex]::Replace($val, '\$\{[^}]+\}', '')
        $parts = $val -split '\s+'
        foreach ($p in $parts) {
            if ($p -ne '') { $classNames[$p] = $file.Name }
        }
    }
    $matches = [regex]::Matches($content, 'class="([^"]*)"')
    foreach ($m in $matches) {
        $parts = $m.Groups[1].Value -split '\s+'
        foreach ($p in $parts) {
            if ($p -ne '') { $classNames[$p] = $file.Name }
        }
    }
    $matches = [regex]::Matches($content, 'className=\{([^}]+)\}')
    foreach ($m in $matches) {
        $val = $m.Groups[1].Value
        if ($val -notmatch '^\s*`') {
            $litMatches = [regex]::Matches($val, "'([^']+)'")
            foreach ($lm in $litMatches) {
                $parts = $lm.Groups[1].Value -split '\s+'
                foreach ($p in $parts) {
                    if ($p -ne '') { $classNames[$p] = $file.Name }
                }
            }
            $litMatches = [regex]::Matches($val, '"([^"]+)"')
            foreach ($lm in $litMatches) {
                $parts = $lm.Groups[1].Value -split '\s+'
                foreach ($p in $parts) {
                    if ($p -ne '') { $classNames[$p] = $file.Name }
                }
            }
        }
    }
}
foreach ($cls in $classNames.Keys | Sort-Object) {
    Write-Host "$cls -> $($classNames[$cls])"
}