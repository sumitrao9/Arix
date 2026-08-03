const icons = require('lucide-react')
const names = Object.keys(icons).filter(k => k !== 'createElement' && k !== 'forwardRef' && typeof icons[k] === 'function')
const terms = ['Mail', 'Email', 'Send', 'Link', 'Table', 'Row', 'Header', 'Body', 'Cell', 'Template', 'List', 'Search', 'Paste', 'Git', 'Repo', 'Tag', 'Website', 'Chain', 'Connection', 'Hub', 'Node', 'Graph', 'Topology', 'Flow', 'Decision', 'Branch', 'Fork', 'Happy', 'Sad', 'Neutral', 'Sentiment', 'Blur']
const filtered = names.filter(n => terms.some(t => n.includes(t)))
console.log(filtered.join('\n'))
