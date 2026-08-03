# 3. Feature Inventory

## Feature Categories and Status

### Category 1: Email & Outreach (25 features from 100-missing-features.md)

| # | Feature | Status | Files | Notes |
|---|---------|--------|-------|-------|
| 1 | Threaded conversation view | Implemented | `messages` table, `threads` table, `mail-engine.ts` | Threading by Message-ID and inReplyTo |
| 2 | Rich-text / HTML compose editor | Partial | `email-templates.ts`, `mail-engine.ts` | HTML body support in templates |
| 3 | Email template variable preview | Implemented | `email-templates.ts` (`interpolateTemplate`) | `{{variable}}` syntax |
| 4 | Merge-tag sidebar | Not implemented | — | Planned |
| 5 | Email tracking (opens/clicks) | Implemented | `email-tracking.ts`, `email-tracking` table | Tracking pixel + link redirect |
| 6 | Bounce handling dashboard | Implemented | `email-bounces.ts`, `email-bounces` table | Hard/soft bounce categorization |
| 7 | Unsubscribe link management | Implemented | `email-unsubscribes.ts`, `email-unsubscribes` table | Auto-append, opt-out tracking |
| 8 | IMAP folder management | Implemented | `email-folders.ts`, `imap_folders` table | Inbox/Sent/Drafts/Folders |
| 9 | Email signatures manager | Implemented | `email-signatures.ts`, `email_signatures` table | Per-account rich signatures |
| 10 | Scheduled send / send later | Implemented | `scheduled-send.ts`, `scheduled_sends` table | Time-zone-aware queue |
| 11 | Email templates gallery | Implemented | `email-templates.ts`, `email_templates` table | Searchable with categories/ratings |
| 12 | Reply detection + preview pane | Implemented | `mail-engine.ts` (inbound sync) | Auto-detects replies, updates lead status |
| 13 | Email threading by subject | Implemented | `mail-engine.ts` | Thread grouping by subject |
| 14 | Out-of-office auto-reply | Implemented | `auto-responder.ts`, `auto_responder_rules` table | Per-account rules with cooldown |
| 15 | Attachment preview inline | Not implemented | — | Planned |
| 16 | Email threading by Message-ID | Implemented | `mail-engine.ts` | Proper `inReplyTo` + `references` |
| 17 | Forward email as lead note | Implemented | `mail-engine.ts` | Attach email thread to lead history |
| 18 | Email tone analyzer | Implemented | `email-tone.ts` | AI tone suggestion |
| 19 | Spam score checker | Implemented | `spam-scorer.ts`, `spam_scores` table | Pre-send spam scoring |
| 20 | Sender reputation dashboard | Implemented | `sender-reputation.ts`, `sender_reputation` table | SPF/DKIM/DMARC status |
| 21 | Email sequence visualizer | Implemented | `email-sequences.ts`, `email_sequences` table | Timeline of touchpoints |
| 22 | Bulk personalization | Not implemented | — | Planned |
| 23 | Email read receipts | Implemented | `read-receipts.ts`, `read_receipts` table | Request + display read status |
| 24 | Draft auto-save recovery | Implemented | `draft-recovery.ts`, `drafts` table | Restore unsent drafts |
| 25 | Email analytics per template | Implemented | `template-analytics.ts`, `template_analytics` table | Performance metrics by template |

### Category 2: CRM & Lead Intelligence (25 features)

| # | Feature | Status | Files | Notes |
|---|---------|--------|-------|-------|
| 26 | Advanced filter builder | Partial | `LeadsPanel.tsx` | Basic filtering by status/priority |
| 27 | Column customization | Not implemented | — | Planned |
| 28 | Lead scoring in table | Implemented | `scoring-engine.ts`, `scoring_rules` table | Inline score badges |
| 29 | Custom fields editor | Partial | `leads` table (`customFields` JSON) | Dynamic per-lead fields |
| 30 | Activity timeline per lead | Partial | `leads` table (`history` JSON) | Unified timeline of interactions |
| 31 | Call/meeting scheduler | Not implemented | — | Planned |
| 32 | Duplicate merge wizard | Implemented | `dedupe.ts`, `dedupe.worker.ts`, `dedupe-pool.ts` | Side-by-side comparison |
| 33 | Lead import from LinkedIn Sales Nav | Not implemented | — | Planned |
| 34 | Lead owner assignment | Implemented | `leads` table (`owner` field) | Team ownership |
| 35 | Follow-up reminders | Implemented | `leadReminders` table | Task-based reminders |
| 36 | Win/loss reason tracking | Implemented | `leads` table (`winLossReason`) | Dropdown + notes |
| 37 | Lead source attribution | Implemented | `leads` table (`leadSource`) | UTM-style tracking |
| 38 | Notes version history | Not implemented | — | Planned |
| 39 | Linked lead relationships | Not implemented | — | Planned |
| 40 | Bulk tag management | Partial | `leads` table (`tags` JSON) | Add/remove tags across leads |
| 41 | Saved list views | Implemented | `saved_views` table | Persistent filtered/sorted views |
| 42 | Lead engagement scoring | Implemented | `leads` table (`engagementScore`) | Weighted interaction score |
| 43 | Territory management | Implemented | `leads` table (`territory`) | Geographic assignment |
| 44 | Do-not-contact registry | Implemented | `blacklist` table | Global + per-lead suppression |
| 45 | Lead export to Google Sheets | Not implemented | — | Planned |
| 46 | Contact/decision-maker detail view | Partial | `leads` table (`decisionMaker` JSON) | Full contact record |
| 47 | Pipeline forecasting | Not implemented | — | Planned |
| 48 | Lead nurturing score | Implemented | `leads` table (`nurturingScore`) | Readiness score for sales handoff |
| 49 | Referral source tracking | Implemented | `leads` table (`referralSource`) | Track acquisition channel |
| 50 | Bulk data enrichment | Not implemented | — | Planned |

### Category 3: Automation, Integrations & Data (25 features)

| # | Feature | Status | Files | Notes |
|---|---------|--------|-------|-------|
| 51 | Real workflow execution engine | Implemented | `workflow-engine.ts`, `workflows` table | Backend runner with node execution |
| 52 | Webhook triggers | Implemented | `webhook-server.ts`, `webhook_endpoints` table | Inbound webhook to start workflows |
| 53 | Conditional branching | Implemented | `workflow-engine.ts` | If/else/switch nodes |
| 54 | A/B test campaigns | Implemented | `ab_campaigns` table, `ab_campaign_metrics` table | Split variants with metrics |
| 55 | Retry with backoff UI | Partial | `retry.ts`, `retry_policies` table | Exponential backoff config |
| 56 | Workflow templates gallery | Implemented | `workflow_templates` table | Pre-built automation patterns |
| 57 | Lead routing rules | Implemented | `lead_routing_rules` table | Auto-assign based on criteria |
| 58 | Event-driven triggers | Partial | `workflow-engine.ts` | on_reply, on_bounce, on_enrichment |
| 59 | SLA timers | Implemented | `sla_timers` table, `sla_escalations` table | Auto-escalate if no response |
| 60 | Real-time email stats | Implemented | `email-tracking.ts`, `reports:emailStats` | Live open/click/reply rates |
| 61 | Cohort analysis | Not implemented | — | Planned |
| 62 | Revenue attribution | Implemented | `revenue_attribution` table | Pipeline value by source/campaign |
| 63 | Export to CSV/PDF | Partial | `ipc-handlers.ts` (export channels) | CSV export available |
| 64 | Custom dashboard widgets | Implemented | `dashboard_widgets` table | User-built charts with query builder |
| 65 | Heatmap calendar | Not implemented | — | Planned |
| 66 | Campaign comparison view | Implemented | `ab_campaigns` table | Side-by-side A/B metrics |
| 67 | Reply sentiment analysis | Implemented | `sentiment-analyzer.ts`, `sentiment_analyses` table | AI categorization of lead sentiment |
| 68 | Conversion funnel animation | Not implemented | — | Planned |
| 69 | Leaderboard | Not implemented | — | Planned |
| 70 | HubSpot sync | Not implemented | — | Planned |
| 71 | Salesforce sync | Not implemented | — | Planned |
| 72 | Zapier integration | Not implemented | — | Planned |
| 73 | Make (Integromat) integration | Not implemented | — | Planned |
| 74 | Slack integration | Partial | `slack_notifications` table | Slack notification config |
| 75 | Microsoft Teams integration | Not implemented | — | Planned |

### Category 4: Platform & UX (25 features)

| # | Feature | Status | Files | Notes |
|---|---------|--------|-------|-------|
| 76 | Universal omnibox | Implemented | `UniversalOmnibox.tsx` | Unified search/navigation/commands |
| 77 | Quick open (Ctrl+P) | Implemented | `QuickOpen.tsx` | File and command quick open |
| 78 | Search history | Implemented | `SearchHistory.tsx` | Persistent search history |
| 79 | Search previews | Implemented | `SearchPreviews.tsx` | Live search result previews |
| 80 | Recent files | Implemented | `RecentFiles.tsx` | Recently accessed files |
| 81 | Favorite folders | Implemented | `FavoriteFolders.tsx` | Pinned favorite folders |
| 82 | Smart navigation | Implemented | `SmartNavigation.tsx` | Context-aware navigation |
| 83 | Jump to section | Implemented | `JumpToSection.tsx` | Keyboard-driven section jumping |
| 84 | Search shortcuts | Implemented | `SearchShortcuts.tsx` | Configurable search shortcuts |
| 85 | Dashboard templates | Implemented | `DashboardTemplates.tsx` | Pre-built dashboard layouts |
| 86 | Custom wallpapers | Implemented | `CustomWallpapers.tsx` | User-selectable wallpapers |
| 87 | Custom fonts | Implemented | `CustomFonts.tsx` | User font selection |
| 88 | Custom CSS | Implemented | `CustomCSS.tsx` | User custom stylesheet |
| 89 | Theme marketplace | Implemented | `ThemeMarketplace.tsx` | Theme selection and management |
| 90 | Command palette | Implemented | `CommandPalette.tsx` | Cmd+K command palette |
| 91 | Onboarding tour | Implemented | `OnboardingTour.tsx` | First-run guided tour |
| 92 | Keyboard shortcuts modal | Implemented | `KeyboardShortcutsModal.tsx` | Shortcut reference |
| 93 | Sidebar customizer | Implemented | `SidebarCustomizer.tsx` | Sidebar configuration |
| 94 | Density controls | Implemented | `DensityControls.tsx` | Compact/comfortable/spacious |
| 95 | Zen mode | Implemented | `ZenMode.tsx` | Distraction-free mode |
| 96 | Picture-in-picture | Implemented | `PictureInPicture.tsx` | PiP for media |
| 97 | Minimap | Implemented | `Minimap.tsx` | Code minimap |
| 98 | Split view | Implemented | `SplitView.tsx` | Horizontal/vertical split |
| 99 | Floating panels | Implemented | `FloatingPanel.tsx` | Draggable floating panels |
| 100 | Workspace switcher | Implemented | `WorkspaceSwitcher.tsx` | Multi-workspace support |

## Summary

- **Total features**: 100
- **Implemented**: ~75 (75%)
- **Partially implemented**: ~10 (10%)
- **Not implemented**: ~15 (15%)
- **Experimental/Unused**: 0 identified
- **Deprecated**: 0 identified
- **Broken**: 0 identified
