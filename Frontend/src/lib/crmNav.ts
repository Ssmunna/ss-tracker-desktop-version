import {
    Activity,
    BarChart3,
    BellRing,
    CalendarClock,
    LayoutDashboard,
    Library,
    ListChecks,
    Settings,
    Upload,
    Users,
    type LucideIcon,
} from 'lucide-react';

import type { NavGroup } from '@/layouts/AppShell';

import { hasAnyPermission } from './permissions';

interface CrmNavItem {
    label: string;
    to: string;
    icon: LucideIcon;
    /** Visible when the user has ANY of these. */
    permissions: string[];
    end?: boolean;
    badge?: 'followups';
}

interface CrmNavGroup {
    label: string;
    items: CrmNavItem[];
}

/** Every permission that opens CRM Settings (it has a tab per area). */
export const CRM_SETTINGS_PERMISSIONS = [
    'crm.settings.manage',
    'crm.kpi.manage',
    'crm.members.manage',
    'crm.permissions.manage',
];

export const CRM_REPORT_PERMISSIONS = [
    'crm.reports.followups',
    'crm.reports.today',
    'crm.reports.monthly',
    'crm.reports.performance',
];

const blueprint: CrmNavGroup[] = [
    {
        label: 'CRM',
        items: [
            {
                label: 'Dashboard',
                to: '/crm',
                icon: LayoutDashboard,
                permissions: ['crm.access'],
                end: true,
            },
        ],
    },
    {
        label: 'Lead Management',
        items: [
            {
                label: 'All Leads',
                to: '/crm/leads',
                icon: Users,
                permissions: ['crm.access'],
                end: true,
            },
            {
                label: 'Follow-ups',
                to: '/crm/followups',
                icon: CalendarClock,
                permissions: ['crm.access'],
                badge: 'followups',
            },
            {
                label: 'Reminders',
                to: '/crm/reminders',
                icon: BellRing,
                permissions: ['crm.access'],
            },
            {
                label: 'Import',
                to: '/crm/leads/import',
                icon: Upload,
                permissions: ['crm.leads.import'],
            },
        ],
    },
    {
        label: 'Reports',
        items: [
            {
                label: 'Followups',
                to: '/crm/reports/followups',
                icon: ListChecks,
                permissions: ['crm.reports.followups'],
            },
            {
                label: 'Today Report',
                to: '/crm/reports/today',
                icon: BarChart3,
                permissions: ['crm.reports.today'],
            },
            {
                label: 'Monthly Report',
                to: '/crm/reports/monthly',
                icon: BarChart3,
                permissions: ['crm.reports.monthly'],
            },
            {
                label: 'Performance Report',
                to: '/crm/reports/performance',
                icon: BarChart3,
                permissions: ['crm.reports.performance'],
            },
        ],
    },
    {
        label: 'Resources',
        items: [
            {
                label: 'RMS',
                to: '/crm/rms',
                icon: Library,
                permissions: ['crm.rms.view'],
            },
        ],
    },
    {
        label: 'More',
        items: [
            {
                label: 'Activities',
                to: '/crm/activities',
                icon: Activity,
                permissions: ['crm.access'],
            },
            {
                label: 'Settings',
                to: '/crm/settings',
                icon: Settings,
                permissions: CRM_SETTINGS_PERMISSIONS,
            },
        ],
    },
];

/** The CRM sidebar for this user: only items they may open, no empty groups. */
export function buildCrmNav(
    permissions: readonly string[],
    followups = 0,
): NavGroup[] {
    return blueprint
        .map((group) => ({
            label: group.label,
            items: group.items
                .filter((item) =>
                    hasAnyPermission(permissions, item.permissions),
                )
                .map(({ label, to, icon, end, badge }) => ({
                    label,
                    to,
                    icon,
                    end,
                    badge: badge === 'followups' ? followups : undefined,
                })),
        }))
        .filter((group) => group.items.length > 0);
}

export const isCrmPath = (pathname: string) =>
    pathname === '/crm' || pathname.startsWith('/crm/');
