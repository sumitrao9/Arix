# Arix — 100 Missing Features (4 Categories)

## Category 1: Email & Outreach (25 features)

1. Threaded conversation view — per-thread message list with reply chain
2. Rich-text / HTML compose editor — bold, italic, links, images in emails
3. Email template variable preview — live `{{businessName}}` interpolation preview before send
4. Merge-tag sidebar — drag-and-drop personalization tokens into compose
5. Email tracking (opens/clicks) — tracking pixel + link redirect analytics
6. Bounce handling dashboard — hard/soft bounce categorization with auto-suppression
7. Unsubscribe link management — auto-append, track opt-outs, legal compliance
8. IMAP folder management — Inbox/Sent/Drafts/Trash/Labels browser
9. Email signatures manager — per-account rich signatures with variables
10. Scheduled send / send later — time-zone-aware queue with calendar picker
11. Email templates gallery — searchable template library with categories and ratings
12. Reply detection + preview pane — inline thread preview without opening compose
13. Email threading by subject — group related messages into conversation threads
14. Out-of-office auto-reply — per-account auto-responder rules
15. Attachment preview inline — PDF/image/doc preview without download
16. Email threading by Message-ID — proper `inReplyTo` + `references` threading
17. Forward email as lead note — attach email thread to lead history
18. Email tone analyzer — AI suggestion for outreach tone/formality
19. Spam score checker — pre-send spam-trap and deliverability scoring
20. Sender reputation dashboard — domain/IP health, SPF/DKIM/DMARC status
21. Email sequence visualizer — timeline of touchpoints per lead
22. Bulk personalization — merge custom fields into bulk sends
23. Email read receipts — request + display read status
24. Draft auto-save recovery — restore unsent drafts after crash
25. Email analytics per template — performance metrics by template

## Category 2: CRM & Lead Intelligence (25 features)

26. Advanced filter builder — multi-condition AND/OR filters with date ranges
27. Column customization — show/hide/sort table columns with persistent layout
28. Lead scoring in table — inline score badge with color-coded priority
29. Custom fields editor — dynamic per-lead custom field creation
30. Activity timeline per lead — unified timeline of emails, calls, notes, enrichment
31. Call/meeting scheduler — calendar booking with timezone conversion
32. Duplicate merge wizard — side-by-side comparison before merging
33. Lead import from LinkedIn Sales Nav — direct profile scraping + CRM sync
34. Lead owner assignment — team ownership with role-based visibility
35. Follow-up reminders — task-based reminders with notification escalation
36. Win/loss reason tracking — dropdown + notes for closed deals
37. Lead source attribution — UTM-style tracking per acquisition channel
38. Notes version history — diff view of lead note changes over time
39. Linked lead relationships — company ↔ contacts ↔ deals hierarchy
40. Bulk tag management — add/remove tags across filtered lead sets
41. Saved list views — persistent filtered/sorted views like "Hot Leads NYC"
42. Lead engagement scoring — weighted interaction score (opens, replies, clicks)
43. Territory management — geographic assignment rules for sales teams
44. Do-not-contact registry — global + per-lead suppression lists
45. Lead export to Google Sheets — real-time sync export
46. Contact/decision-maker detail view — full contact record with interaction history
47. Pipeline forecasting — weighted pipeline value prediction
48. Lead nurturing score — readiness score for sales handoff
49. Referral source tracking — track how leads discover your business
50. Bulk data enrichment — enrich entire filtered lead lists in one action

## Category 3: Automation, Integrations & Data (25 features)

51. Real workflow execution engine — actual backend runner (not UI mock)
52. Webhook triggers — inbound webhook to start/stop workflows
53. Conditional branching — if/else/switch nodes in automation canvas
54. A/B test campaigns — split variants, statistical significance tracking
55. Retry with backoff UI — visual exponential backoff graph
56. Workflow templates gallery — pre-built automation patterns
57. Lead routing rules — auto-assign based on score/territory/language
58. Event-driven triggers — on_reply, on_bounce, on_enrichment_complete
59. SLA timers — auto-escalate if no response within X hours
60. Real-time email stats — live open/click/reply rates from tracking data
61. Cohort analysis — leads by acquisition week/month retention curves
62. Revenue attribution — pipeline value by source/campaign/rep
63. Export to CSV/PDF — reports export in multiple formats
64. Custom dashboard widgets — user-built charts with query builder
65. Heatmap calendar — activity intensity by day/hour
66. Campaign comparison view — side-by-side A/B campaign metrics
67. Reply sentiment analysis — AI categorization of lead sentiment
68. Conversion funnel animation — animated stage transitions
69. Leaderboard — top performers by outreach metrics
70. HubSpot sync — two-way CRM sync
71. Salesforce sync — object mapping + field sync
72. Pipedrive sync — deal/activity sync
73. Zoho CRM sync — lead/contact sync
74. Slack notifications — campaign milestones to Slack channel
75. Zapier / Make webhooks — trigger external automations

## Category 4: UX, Search, Developer & Platform (25 features)

76. Download manager panel — persistent download list with pause/resume/retry
77. Cookie manager per session — view/edit/export/import cookies
78. Proxy rotation scheduler — auto-rotate proxies on failure/cooldown
79. CAPTCHA solving integration — 2captcha/Anti-Captcha API hookup
80. Browser fingerprint randomization — canvas/audio/WebGL fingerprint masking
81. Headless browser mode — run scraper without visible window
82. Scraper result validation — auto-validate scraped data quality before save
83. Scraper template system — reusable extraction rules per site
84. Screenshot diff tool — compare screenshots across time/proxies
85. Proxy health monitor — latency/failure tracking per proxy endpoint
86. Dark/light mode toggle — automatic theme switching by OS preference
87. Keyboard shortcut customizer — user-defined hotkeys for all actions
88. Focus mode / zen mode — hide all panels except active workspace
89. Panel drag-to-float — detach panels into separate windows
90. Resize handle indicators — visible drag handles for all splitters
91. Empty state illustrations — SVG illustrations for zero-data states
92. Onboarding tour — first-run walkthrough of key features
93. Tooltip help system — context-aware help on all controls
94. Accessibility labels — ARIA labels on all interactive elements
95. High contrast theme — WCAG AAA contrast compliance
96. Global search across all modules — unified results from leads, emails, templates, files
97. Saved searches — persistent search queries with alerts
98. Recent items quick-access — recently opened leads/files/templates
99. Breadcrumb navigation — deep-link breadcrumbs in all panels
100.  Plugin SDK — build custom modules with hot-reload

## Category 5: Widgets (20 features)

141. Clock widget — live digital/analog clock with timezone + 12/24h toggle in a draggable board
142. Calendar widget — month-view calendar with event markers and next/prev navigation
143. Weather widget — current conditions + 5-day forecast with auto location detect + manual city
144. Notes widget — sticky markdown note pad with live preview, persisted to localStorage
145. Sticky notes — multiple floating color-coded sticky notes with drag, resize, pin
146. Calculator widget — full calculator with history, keyboard support, copy result
147. System monitor widget — aggregate system health overview (CPU, RAM, disk, network)
148. CPU widget — real-time CPU usage with per-core breakdown bar
149. RAM widget — memory usage breakdown (used/free/total) with process listing
150. Disk widget — per-drive disk usage with bar chart and IO activity
151. Network widget — live upload/download bandwidth with connection type detection
152. Downloads widget — active download list with progress, pause/resume/retry inline
153. Recent activity widget — feed of recent system actions with module icons
154. Git widget — current branch, ahead/behind status, recent commits quick view
155. Timer widget — countdown timer with label, sound alarm, and lap recording
156. Pomodoro widget — 25-min focus + 5-min break cycles with auto-loop and sound notifications
157. World clock — multiple timezone clocks in a single panel with city search
158. Quick launch widget — configurable grid of shortcuts to open modules, URLs, files, scripts
159. Music widget — integrated music player with playlist, playback controls, and volume
160. Custom widget SDK — declarative widget registry so plugins can register new dashboard widgets

## Category 6: Productivity (20 features)

161. Clipboard manager — central clipboard history panel with search and filters
162. Clipboard history — persist clipboard entries (text, images, files) across sessions
163. Clipboard pinning — pin favorite clipboard items to keep them from expiring
164. Snippets manager — CRUD library of reusable text/code snippets with keyboard triggers
165. Favorites manager — save and organize favorite files, leads, URLs, and commands
166. Global quick notes — hotkey-triggered global note capture that floats over any window
167. Floating quick note — always-on-top detached note window with transparency + resize
168. Session restore — save and restore full window/tab layouts and active documents
169. Workspace snapshots — capture and name full workspace states for instant recall
170. Smart bookmarks — tag-based bookmark manager with auto-categorization and search
171. Smart folders — saved dynamic search folders with live result counts
172. Batch rename — multi-file rename with patterns, sequential numbering, and preview
173. Recent projects — list of recently opened projects/workspaces with quick launch
174. Pin any item — pin files, leads, or widgets to a persistent quick-access shelf
175. Drag multiple files — multi-select and drag-drop files across panes and the desktop
176. Multi-pane explorer — split-pane file explorer with independent directory trees
177. Activity timeline — chronological timeline of all user actions and system events
178. Undo history viewer — visual undo/redo stack showing all previous actions
179. Task switcher — Alt+Tab style switcher for open panels, tabs, and documents
180. Cross-project navigation — quick jump between open projects and workspaces
