import { db } from '../db/client'
import { text, integer, sqliteTable } from 'drizzle-orm/sqlite-core'
import { eq } from 'drizzle-orm'

export const scraperTemplates = sqliteTable('scraper_templates', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  urlPattern: text('url_pattern').notNull(),
  selectors: text('selectors').notNull(),
  version: integer('version').default(1),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
})

export interface ScraperFieldSelector {
  name: string
  selector: string
  attribute?: string
  regex?: string
}

export interface ScraperTemplate {
  id: string
  name: string
  urlPattern: string
  selectors: {
    container: string
    fields: ScraperFieldSelector[]
  }
  version: number
  createdAt: number
  updatedAt: number
}

export class ScraperTemplateManager {
  async saveTemplate(
    template: Omit<ScraperTemplate, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ): Promise<string> {
    const now = Date.now()
    const id = template.id || `tpl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`

    await db
      .insert(scraperTemplates)
      .values({
        id,
        name: template.name,
        urlPattern: template.urlPattern,
        selectors: JSON.stringify(template.selectors),
        version: 1,
        createdAt: now,
        updatedAt: now
      })
      .run()

    return id
  }

  async listTemplates(): Promise<ScraperTemplate[]> {
    const rows = await db.select().from(scraperTemplates)
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      urlPattern: r.urlPattern,
      selectors: JSON.parse(r.selectors),
      version: r.version || 1,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt
    }))
  }

  async getTemplate(id: string): Promise<ScraperTemplate | null> {
    const [row] = await db.select().from(scraperTemplates).where(eq(scraperTemplates.id, id))
    if (!row) return null
    return {
      id: row.id,
      name: row.name,
      urlPattern: row.urlPattern,
      selectors: JSON.parse(row.selectors),
      version: row.version || 1,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt
    }
  }

  async getTemplateForUrl(url: string): Promise<ScraperTemplate | null> {
    const templates = await this.listTemplates()
    for (const t of templates) {
      try {
        const pattern = new RegExp(t.urlPattern)
        if (pattern.test(url)) return t
      } catch {
        if (url.includes(t.urlPattern)) return t
      }
    }
    return null
  }

  async deleteTemplate(id: string): Promise<void> {
    await db.delete(scraperTemplates).where(eq(scraperTemplates.id, id))
  }

  async applyTemplate(webContents: any, template: ScraperTemplate): Promise<any[]> {
    const { selectors } = template
    const containerSel = selectors.container
    const fieldSelectors = selectors.fields

    const script = `
      (function() {
        const containers = document.querySelectorAll('${containerSel.replace(/'/g, "\\'")}');
        const results = [];
        containers.forEach(function(container) {
          const row = {};
          ${fieldSelectors
            .map((f) => {
              const sel = f.selector.replace(/'/g, "\\'")
              if (f.attribute) {
                return `row['${f.name}'] = container.querySelector('${sel}')?.getAttribute('${f.attribute}') || '';`
              }
              return `row['${f.name}'] = container.querySelector('${sel}')?.textContent?.trim() || '';`
            })
            .join('\n')}
          ${fieldSelectors
            .filter((f) => f.regex)
            .map((f) => {
              const re = (f.regex || '').replace(/'/g, "\\'")
              return `if (row['${f.name}']) { row['${f.name}'] = (row['${f.name}'].match(/${re}/) || [row['${f.name}']])[0]; }`
            })
            .join('\n')}
          results.push(row);
        });
        return JSON.stringify(results);
      })();
    `

    const result = await webContents.executeJavaScript(script)
    try {
      return typeof result === 'string' ? JSON.parse(result) : result
    } catch {
      return []
    }
  }

  async generateFromUrl(webContents: any, url: string): Promise<ScraperTemplate> {
    const scrapeScript = `
      (function() {
        const fields = {};
        const ldScripts = document.querySelectorAll('script[type="application/ld+json"]');
        if (ldScripts.length > 0) {
          try {
            const data = JSON.parse(ldScripts[0].textContent);
            const item = Array.isArray(data) ? data[0] : (data['@graph']?.[0] || data);
            const sample = {
              name: item.name || '',
              telephone: item.telephone || '',
              address: typeof item.address === 'object' ? JSON.stringify(item.address) : (item.address || ''),
              url: item.url || '',
              email: item.email || '',
              '@type': item['@type'] || ''
            };
            Object.keys(sample).forEach(k => fields[k] = { selector: '[data-field="' + k + '"]', attribute: k === 'url' || k === 'email' ? 'href' : undefined });
          } catch(e) {}
        }
        return { fields, url: '${url.replace(/'/g, "\\'")} };
      })();
    `

    const gen = await webContents.executeJavaScript(scrapeScript)
    return {
      id: `gen-${Date.now()}`,
      name: `Auto: ${new URL(url).hostname}`,
      urlPattern: new URL(url).hostname,
      selectors: {
        container: 'body',
        fields: gen.fields || []
      },
      version: 1,
      createdAt: Date.now(),
      updatedAt: Date.now()
    }
  }
}
