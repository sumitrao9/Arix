# Feature 51: Real Workflow Execution Engine

## Goal

Wire the existing `WorkflowEngine` and `WebhookServer` into the Electron main process as a real backend runner, replacing the UI-mock-only automation behavior.

## Scope

- Fix TS errors in `src/main/services/workflow-engine.ts`
- Fix TS errors in `src/main/services/webhook-server.ts`
- Wire engine + webhook server into `src/main/index.ts` app lifecycle
- Expose workflow execution controls via IPC in `src/main/ipc-handlers.ts`
- Update `src/renderer/src/modules/automations/AutomationsPanel.tsx` to run real workflows

## Steps

1. Fix `executeChildrenSequentially` bogus DB query in workflow-engine.ts
2. Fix `queueWorkflowForRetry` to actually re-queue execution
3. Fix missing `eq` import usage in webhook-server.ts
4. Add workflow + webhook server startup in main.ts after JobQueue init
5. Add IPC handlers: `workflows:list`, `workflows:save`, `workflows:delete`, `workflows:activate`, `workflows:run`, `workflows:logs`
6. Update AutomationsPanel to call real IPC and show live execution logs
