$files = Get-ChildItem -Path 'C:\Ownbuilt\Arix\src\renderer\src\modules' -Recurse -Filter '*.tsx'
$classNames = @()
foreach ($file in $files) {
    $content = Get-Content $file.FullName -Raw
    # className="..."
    $matches = [regex]::Matches($content, 'className="([^"]*)"')
    foreach ($m in $matches) {
        $parts = $m.Groups[1].Value -split '\s+'
        foreach ($p in $parts) {
            if ($p -ne '') { $classNames += $p }
        }
    }
    # className={`...`} - template literal with possible ${} expressions
    $matches = [regex]::Matches($content, 'className={`([^`]*)`}')
    foreach ($m in $matches) {
        $val = $m.Groups[1].Value
        # Remove ${...} expressions
        $val = [regex]::Replace($val, '\$\{[^}]+\}', '')
        $parts = $val -split '\s+'
        foreach ($p in $parts) {
            if ($p -ne '') { $classNames += $p }
        }
    }
    # class="..."
    $matches = [regex]::Matches($content, 'class="([^"]*)"')
    foreach ($m in $matches) {
        $parts = $m.Groups[1].Value -split '\s+'
        foreach ($p in $parts) {
            if ($p -ne '') { $classNames += $p }
        }
    }
    # className={...} with string literals (ternary, concat, etc.)
    $matches = [regex]::Matches($content, 'className=\{([^}]+)\}')
    foreach ($m in $matches) {
        $val = $m.Groups[1].Value
        if ($val -notmatch '^\s*`') {
            $literalMatches = [regex]::Matches($val, "'([^']+)'")
            foreach ($lm in $literalMatches) {
                $parts = $lm.Groups[1].Value -split '\s+'
                foreach ($p in $parts) {
                    if ($p -ne '') { $classNames += $p }
                }
            }
            $literalMatches = [regex]::Matches($val, '"([^"]+)"')
            foreach ($lm in $literalMatches) {
                $parts = $lm.Groups[1].Value -split '\s+'
                foreach ($p in $parts) {
                    if ($p -ne '') { $classNames += $p }
                }
            }
        }
    }
}
$classNames | Sort-Object -Unique