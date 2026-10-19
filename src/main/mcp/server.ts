/**
 * Arix MCP Server — exposes Arix automation capabilities to external AI agents
 * (Claude, Cursor, etc.) via the Model Context Protocol (MCP).
 *
 * This server runs as a stdio subprocess and provides:
 * - List available workflows and their status
 * - Execute workflows with parameters
 * - Get lead data and enrichment status
 * - Get campaign analytics
 * - Create and manage tasks
 *
 * Usage:
 *   In Claude Desktop config:
 *   {
 *     "mcpServers": {
 *       "arix": {
 *         "command": "node",
 *         "args": ["path/to/arix/out/mcp/server.js"]
 *       }
 *     }
 *   }
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import {
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema
} from '@modelcontextprotocol/sdk/types.js'
import { db } from '../db/client'
import { leads, workflows, workflowExecutions, jobQueue } from '../db/schema'
import { eq, desc, count, sql, and } from 'drizzle-orm'
import { randomUUID } from 'crypto'

// ─── Tool Definitions ─────────────────────────────────────────────────────────

const tools = {
  list_leads: {
    description: 'List leads in the Arix CRM. Optionally filter by status, tags, or limit.',
    inputSchema: {
      type: 'object',
      properties: {
        status: {
          type: 'string',
          description: 'Filter by lead status (e.g., "New", "Contacted", "Interested")',
          enum: ['New', 'Contacted', 'Interested', 'Not Interested', 'Qualified']
        },
        limit: {
          type: 'number',
          description: 'Maximum number of leads to return (default: 20)',
          maximum: 100
        },
        search: { type: 'string', description: 'Search term for business name or website' }
      }
    }
  },

  get_lead: {
    description: 'Get detailed information about a specific lead.',
    inputSchema: {
      type: 'object',
      properties: {
        leadId: { type: 'string', description: 'The unique ID of the lead' }
      },
      required: ['leadId']
    }
  },

  list_workflows: {
    description:
      'List all automation workflows in Arix. Shows workflow name, description, and active status.',
    inputSchema: {
      type: 'object',
      properties: {
        activeOnly: { type: 'boolean', description: 'Only list active workflows' }
      }
    }
  },

  execute_workflow: {
    description:
      'Execute an automation workflow with a lead. The workflow will process the lead through its node pipeline.',
    inputSchema: {
      type: 'object',
      properties: {
        workflowId: { type: 'string', description: 'The ID of the workflow to execute' },
        leadId: { type: 'string', description: 'The ID of the lead to process' },
        variables: {
          type: 'object',
          description: 'Additional variables to pass to the workflow context',
          additionalProperties: true
        }
      },
      required: ['workflowId', 'leadId']
    }
  },

  get_campaign_stats: {
    description:
      'Get analytics and stats for campaigns in Arix. Shows opens, clicks, replies, and conversion rates.',
    inputSchema: {
      type: 'object',
      properties: {
        days: {
          type: 'number',
          description: 'Number of days to include in stats (default: 30)',
          maximum: 365
        }
      }
    }
  },

  create_task: {
    description: 'Create a task in Arix for follow-up or assignment.',
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Task title/summary' },
        description: { type: 'string', description: 'Detailed task description', default: '' },
        priority: {
          type: 'string',
          description: 'Task priority',
          enum: ['low', 'medium', 'high', 'urgent'],
          default: 'medium'
        },
        leadId: { type: 'string', description: 'Optional lead ID to associate with this task' },
        dueDate: { type: 'number', description: 'Optional due date as Unix timestamp' }
      },
      required: ['title']
    }
  },

  enrich_lead: {
    description: 'Run enrichment on a lead to gather firmographic data, tech stack, and scoring.',
    inputSchema: {
      type: 'object',
      properties: {
        leadId: { type: 'string', description: 'The ID of the lead to enrich' }
      },
      required: ['leadId']
    }
  }
}

// ─── Tool Implementations ─────────────────────────────────────────────────────

async function handleToolCall(name: string, args: any): Promise<any> {
  switch (name) {
    case 'list_leads': {
      const { status, limit = 20, search } = args

      const conditions: any[] = []
      if (status) conditions.push(eq(leads.status, status))
      if (search)
        conditions.push(
          sql`(${leads.businessName} LIKE '%${search}%' OR ${leads.website} LIKE '%${search}%')`
        )

      const query = db.select().from(leads).orderBy(desc(leads.createdAt)).limit(limit)
      const allLeads = conditions.length > 0 ? await query.where(and(...conditions)) : await query
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(allLeads, null, 2)
          }
        ]
      }
    }

    case 'get_lead': {
      const { leadId } = args
      const result = await db.select().from(leads).where(eq(leads.id, leadId)).limit(1)
      if (!result[0]) {
        return {
          content: [{ type: 'text', text: `Lead not found with ID: ${leadId}` }],
          isError: true
        }
      }
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(result[0], null, 2)
          }
        ]
      }
    }

    case 'list_workflows': {
      const { activeOnly } = args
      const allWorkflows = activeOnly
        ? await db
            .select()
            .from(workflows)
            .where(eq(workflows.active, true))
            .orderBy(desc(workflows.createdAt))
        : await db.select().from(workflows).orderBy(desc(workflows.createdAt))
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(allWorkflows, null, 2)
          }
        ]
      }
    }

    case 'execute_workflow': {
      const { workflowId, leadId, variables = {} } = args

      // Verify workflow exists
      const wfResult = await db
        .select()
        .from(workflows)
        .where(eq(workflows.id, workflowId))
        .limit(1)
      if (!wfResult[0]) {
        return {
          content: [{ type: 'text', text: `Workflow not found with ID: ${workflowId}` }],
          isError: true
        }
      }

      // Queue the workflow execution
      const executionId = `exec-${randomUUID()}`
      const now = Date.now()
      await db.insert(workflowExecutions).values({
        id: executionId,
        workflowId,
        status: 'running',
        triggeredBy: `mcp-tool:${leadId}`,
        startTime: now,
        createdAt: now,
        updatedAt: now,
        contextJson: JSON.stringify({ leadId, variables })
      })

      // Trigger via job queue event
      const queue = (global as any).jobQueue
      if (queue) {
        await queue.enqueue({
          type: 'workflow:execute',
          payload: { workflowId, leadId, executionId, variables }
        })
      }

      return {
        content: [
          {
            type: 'text',
            text: `Workflow "${wfResult[0].name}" execution queued (execution ID: ${executionId})`
          }
        ]
      }
    }

    case 'get_campaign_stats': {
      const { days = 30 } = args
      const since = Date.now() - days * 24 * 60 * 60 * 1000

      const sentCount = await db
        .select({ count: count() })
        .from(jobQueue)
        .where(sql`${jobQueue.type} = 'lead:outreach' AND ${jobQueue.createdAt} > ${since}`)

      const leadCount = await db
        .select({ count: count() })
        .from(leads)
        .where(sql`${leads.createdAt} > ${since}`)

      const replyCount = await db
        .select({ count: count() })
        .from(jobQueue)
        .where(sql`${jobQueue.type} = 'reply:detected' AND ${jobQueue.createdAt} > ${since}`)

      const stats = {
        period_days: days,
        leads_added: leadCount[0]?.count || 0,
        emails_sent: sentCount[0]?.count || 0,
        replies_received: replyCount[0]?.count || 0,
        reply_rate:
          sentCount[0]?.count > 0
            ? (((replyCount[0]?.count || 0) / sentCount[0].count) * 100).toFixed(1) + '%'
            : '0%'
      }

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(stats, null, 2)
          }
        ]
      }
    }

    case 'create_task': {
      const { title, description = '', priority = 'medium', leadId, dueDate } = args
      const taskId = `task-${randomUUID()}`
      const now = Date.now()

      await db.insert(jobQueue).values({
        id: taskId,
        type: 'task:create',
        payload: JSON.stringify({ title, description, priority, leadId, dueDate }),
        status: 'pending',
        attempts: 0,
        maxAttempts: 3,
        runAt: now,
        createdAt: now,
        updatedAt: now
      })

      return {
        content: [
          {
            type: 'text',
            text: `Task created: "${title}" (ID: ${taskId})`
          }
        ]
      }
    }

    case 'enrich_lead': {
      const { leadId } = args

      // Verify lead exists
      const leadResult = await db.select().from(leads).where(eq(leads.id, leadId)).limit(1)
      if (!leadResult[0]) {
        return {
          content: [{ type: 'text', text: `Lead not found with ID: ${leadId}` }],
          isError: true
        }
      }

      const queue = (global as any).jobQueue
      if (queue) {
        await queue.enqueue({
          type: 'lead:enrich',
          payload: { leadId }
        })
        return {
          content: [
            {
              type: 'text',
              text: `Enrichment queued for lead: ${leadResult[0].businessName}`
            }
          ]
        }
      }

      return {
        content: [{ type: 'text', text: 'No job queue available to process enrichment' }],
        isError: true
      }
    }

    default:
      return {
        content: [{ type: 'text', text: `Unknown tool: ${name}` }],
        isError: true
      }
  }
}

// ─── Server Setup ─────────────────────────────────────────────────────────────

const server = new Server(
  {
    name: 'arix-mcp-server',
    version: '1.0.0'
  },
  {
    capabilities: {
      tools: {},
      resources: {}
    }
  }
)

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: Object.entries(tools).map(([name, def]) => ({
      name,
      description: def.description,
      inputSchema: def.inputSchema
    }))
  }
})

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params
  return await handleToolCall(name, args || {})
})

// ─── Resource Handlers ────────────────────────────────────────────────────────

const resourceTemplates = [
  {
    uriTemplate: 'arix://leads',
    name: 'All Leads',
    description: 'All leads in the CRM'
  },
  {
    uriTemplate: 'arix://leads/{id}',
    name: 'Single Lead',
    description: 'A specific lead by ID'
  },
  {
    uriTemplate: 'arix://workflows',
    name: 'All Workflows',
    description: 'All automation workflows'
  },
  {
    uriTemplate: 'arix://campaigns',
    name: 'Campaign Stats',
    description: 'Campaign analytics and stats'
  }
]

server.setRequestHandler(ListResourcesRequestSchema, async () => {
  return {
    resources: resourceTemplates.map((r) => ({
      uri: r.uriTemplate,
      name: r.name,
      description: r.description,
      mimeType: 'application/json'
    }))
  }
})

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const { uri } = request.params

  try {
    if (uri === 'arix://leads') {
      const allLeads = await db.select().from(leads).orderBy(desc(leads.createdAt)).limit(50)
      return {
        contents: [
          {
            uri,
            mimeType: 'application/json',
            text: JSON.stringify(allLeads, null, 2)
          }
        ]
      }
    }

    const leadMatch = uri.match(/^arix:\/\/leads\/(.+)$/)
    if (leadMatch) {
      const leadId = leadMatch[1]
      const result = await db.select().from(leads).where(eq(leads.id, leadId)).limit(1)
      if (!result[0]) {
        return { contents: [] }
      }
      return {
        contents: [
          {
            uri,
            mimeType: 'application/json',
            text: JSON.stringify(result[0], null, 2)
          }
        ]
      }
    }

    if (uri === 'arix://workflows') {
      const allWorkflows = await db.select().from(workflows).orderBy(desc(workflows.createdAt))
      return {
        contents: [
          {
            uri,
            mimeType: 'application/json',
            text: JSON.stringify(allWorkflows, null, 2)
          }
        ]
      }
    }

    if (uri === 'arix://campaigns') {
      const sentCount = await db
        .select({ count: count() })
        .from(jobQueue)
        .where(sql`${jobQueue.type} = 'lead:outreach'`)
      const leadCount = await db.select({ count: count() }).from(leads)
      const replyCount = await db
        .select({ count: count() })
        .from(jobQueue)
        .where(sql`${jobQueue.type} = 'reply:detected'`)

      return {
        contents: [
          {
            uri,
            mimeType: 'application/json',
            text: JSON.stringify(
              {
                total_leads: leadCount[0]?.count || 0,
                emails_sent: sentCount[0]?.count || 0,
                replies_received: replyCount[0]?.count || 0
              },
              null,
              2
            )
          }
        ]
      }
    }

    return { contents: [] }
  } catch (e: any) {
    return {
      contents: [
        {
          uri,
          mimeType: 'application/json',
          text: JSON.stringify({ error: e.message })
        }
      ]
    }
  }
})

// ─── Start Server ─────────────────────────────────────────────────────────────

const transport = new StdioServerTransport()
server.connect(transport).catch((err) => {
  console.error('Failed to start MCP server:', err)
  process.exit(1)
})
