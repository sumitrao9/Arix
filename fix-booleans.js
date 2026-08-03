const fs = require('fs');
let content = fs.readFileSync('src/main/db/schema.ts', 'utf-8');

// Replace integer with boolean mode - default values should be true/false
content = content.replace(/integer\(([^)]+), \{ mode: 'boolean' \}\)\.default\(0\)/g, "integer($1, { mode: 'boolean' }).default(false)");
content = content.replace(/integer\(([^)]+), \{ mode: 'boolean' \}\)\.default\(1\)/g, "integer($1, { mode: 'boolean' }).default(true)");

fs.writeFileSync('src/main/db/schema.ts', content);
console.log('Done');
