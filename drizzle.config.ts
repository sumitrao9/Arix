import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  schema: './src/main/db/schema.ts',
  relations: './src/main/db/relations.ts',
  out: './drizzle',
  dialect: 'sqlite',
  dbCredentials: {
    url: './temp-introspect.db'
  },
  schemaFilter: (table) => {
    return true
  }
})
