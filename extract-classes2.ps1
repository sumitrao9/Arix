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
    # className={`...`}
    $matches = [regex]::Matches($content, 'className={`([^`]*)`}')
    foreach ($m in $matches) {
        $parts = $m.Groups[1].Value -split '\s+'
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
    # className={...} with string literals inside (ternary, concat, etc.)
    $matches = [regex]::Matches($content, 'className=\{([^}]+)\}')
    foreach ($m in $matches) {
        $val = $m.Groups[1].Value
        # Skip template literals (already handled)
        if ($val -notmatch '^\s*`') {
            # Extract string literals from the expression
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