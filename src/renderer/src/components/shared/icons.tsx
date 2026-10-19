import React from 'react'
import {
  Home,
  Globe,
  Users,
  Search,
  Sparkles,
  Send,
  Zap,
  List,
  ChartBar,
  Mail,
  FolderOpen,
  FileText,
  Terminal,
  Code,
  Square,
  Puzzle,
  GitBranch,
  Star,
  Clock,
  Calendar,
  BookOpen,
  DollarSign,
  Shield,
  MapPin,
  Languages,
  MessageCircle,
  Phone,
  Tag,
  Flag,
  Building,
  Sun,
  Bell,
  Flame,
  Upload,
  ListChecks,
  Box,
  Video,
  CalendarClock,
  LayoutGrid,
  Eye,
  Scale,
  Cpu
} from 'lucide-react'
import { ModuleName } from '../../../../shared/types'

// Single source of truth for module icons — prevents duplication
export const MODULE_ICONS: Record<ModuleName, React.ReactNode> = {
  home: <Home size={12} />,
  browser: <Globe size={12} />,
  leads: <Users size={12} />,
  discovery: <Search size={12} />,
  enrichment: <Sparkles size={12} />,
  campaigns: <Send size={12} />,
  dedupe: (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M18 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm-6 4a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm0-8a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
      <path d="m2 2l20 20" />
    </svg>
  ),
  automations: <Zap size={12} />,
  jobs: <List size={12} />,
  reports: <ChartBar size={12} />,
  'email-accounts': <Mail size={12} />,
  settings: <Home size={12} />,
  system: <Terminal size={12} />,
  files: <FolderOpen size={12} />,
  notes: <FileText size={12} />,
  terminal: <Terminal size={12} />,
  editor: <Code size={12} />,
  whiteboard: <Square size={12} />,
  assets: <FolderOpen size={12} />,
  plugins: <Puzzle size={12} />,
  git: <GitBranch size={12} />,
  favorites: <Star size={12} />,
  projects: <FolderOpen size={12} />,
  explorer: <Search size={12} />,
  activity: <Clock size={12} />,
  clipboard: <FileText size={12} />,
  snippets: <FileText size={12} />,
  widgets: <Square size={12} />,
  'sla-timers': <Clock size={12} />,
  'crm-sync': <Users size={12} />,
  'slack-notifications': <Mail size={12} />,
  'external-webhooks': <Globe size={12} />,
  'email-tracking': <Mail size={12} />,
  'ab-campaigns': <Send size={12} />,
  'retry-policies': <Zap size={12} />,
  'lead-routing': <Users size={12} />,
  'campaigns-analytics': <ChartBar size={12} />,
  calendar: <Calendar size={12} />,
  schedule: <Calendar size={12} />,
  'data-ops': <Sparkles size={12} />,
  'outreach-performance': <ChartBar size={12} />,
  attention: <Bell size={12} />,
  work: <ListChecks size={12} />,
  workbench: <Code size={12} />,
  'automation-hub': <Zap size={12} />,
  'projects-hub': <FolderOpen size={12} />,
  channels: <Phone size={12} />,
  knowledge: <BookOpen size={12} />,
  quotes: <DollarSign size={12} />,
  deliverability: <Shield size={12} />,
  territories: <MapPin size={12} />,
  localization: <Languages size={12} />,
  social: <MessageCircle size={12} />,
  contracts: <FileText size={12} />,
  calls: <Phone size={12} />,
  pipeline: <ChartBar size={12} />,
  invoicing: <DollarSign size={12} />,
  client360: <Users size={12} />,
  tasks: <List size={12} />,
  milestones: <Flag size={12} />,
  'time-tracking': <Clock size={12} />,
  'project-templates': <FileText size={12} />,
  'client-portal': <Users size={12} />,
  qa: <Shield size={12} />,
  cicd: <Zap size={12} />,
  risk: <Shield size={12} />,
  rbac: <Shield size={12} />,
  vendors: <Building size={12} />,
  tickets: <FileText size={12} />,
  'change-requests': <FileText size={12} />,
  renewals: <Clock size={12} />,
  referrals: <Users size={12} />,
  brief: <Sun size={12} />,
  notifications: <Bell size={12} />,
  'lead-intelligence': <Flame size={12} />,
  'bulk-operations': <Upload size={12} />,
  'custom-fields': <ListChecks size={12} />,
  'integration-marketplace': <Box size={12} />,
  meetings: <Video size={12} />,
  booking: <CalendarClock size={12} />,
  segments: <LayoutGrid size={12} />,
  'competitor-intelligence': <Eye size={12} />,
  proposals: <FileText size={12} />,
  'revenue-forecasting': <DollarSign size={12} />,
  compliance: <Scale size={12} />,
  memory: <Cpu size={12} />,
  'automation-config': <Zap size={12} />,
  'integrations-hub': <Box size={12} />,
  'engineering-ops': <Shield size={12} />,
  'lead-assignment': <MapPin size={12} />,
  'revenue-ops': <DollarSign size={12} />,
  'deals-paperwork': <DollarSign size={12} />,
  requests: <Tag size={12} />,
  docs: <BookOpen size={12} />
}

// Shared tag colors for lead categories
/* eslint-disable no-restricted-syntax -- fixed multi-hue category palette; needs 6 stable, mutually-distinct hues
   independent of the OS accent so lead categories stay visually distinguishable across themes */
export const CATEGORY_COLORS: Record<string, string> = {
  hot: '#ef4444',
  warm: '#f59e0b',
  cold: '#3b82f6',
  prospect: '#8b5cf6',
  customer: '#22c55e',
  partner: '#06b6d4'
}

export const getCategoryColor = (category: string): string =>
  CATEGORY_COLORS[category.toLowerCase()] || '#6b7280'
/* eslint-enable no-restricted-syntax */
