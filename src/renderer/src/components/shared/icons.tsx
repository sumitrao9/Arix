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
  Tag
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
      <path d="M18 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm-6 4a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm0-8a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
      />
      <path d="m2 2l20 20" />
    </svg>
  ),
  automations: <Zap size={12} />,
  jobs: <List size={12} />,
  reports: <ChartBar size={12} />,
  'email-accounts': <Mail size={12} />,
  settings: <Home size={12} />,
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
  knowledge: <BookOpen size={12} />,
  quotes: <DollarSign size={12} />,
  deliverability: <Shield size={12} />,
  territories: <MapPin size={12} />,
  localization: <Languages size={12} />,
  social: <MessageCircle size={12} />,
  contracts: <FileText size={12} />,
  calls: <Phone size={12} />
}

// Shared tag colors for lead categories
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
