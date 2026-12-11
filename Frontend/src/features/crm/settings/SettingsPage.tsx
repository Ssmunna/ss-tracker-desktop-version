import { useSearchParams } from 'react-router';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePermissions } from '@/hooks/usePermissions';

import { KpiTargetsTab } from './KpiTargetsTab';
import { LookupTab } from './LookupTab';
import { LOOKUPS } from './lookups';
import { RolesTab } from './RolesTab';
import { TeamTab } from './TeamTab';
import { WeekendTab } from './WeekendTab';

interface SettingsTab {
    value: string;
    label: string;
    permission: string;
    content: React.ReactNode;
}

/** CRM Settings: the dynamic lists, the CRM team and the role/permission matrix. */
export function CrmSettingsPage() {
    const { can } = usePermissions();
    const [params, setParams] = useSearchParams();
    const tabs: SettingsTab[] = [
        ...LOOKUPS.map((lookup) => ({
            value: lookup.slug,
            label: lookup.tab,
            permission: 'crm.settings.manage',
            content: <LookupTab slug={lookup.slug} />,
        })),
        {
            value: 'weekend',
            label: 'Weekend',
            permission: 'crm.settings.manage',
            content: <WeekendTab />,
        },
        {
            value: 'kpi',
            label: 'KPI Targets',
            permission: 'crm.kpi.manage',
            content: <KpiTargetsTab />,
        },
        {
            value: 'team',
            label: 'Team',
            permission: 'crm.members.manage',
            content: <TeamTab />,
        },
        {
            value: 'roles',
            label: 'Roles & Permissions',
            permission: 'crm.permissions.manage',
            content: <RolesTab />,
        },
    ].filter((tab) => can(tab.permission));
    const requested = params.get('tab');
    const current = tabs.find((tab) => tab.value === requested) ?? tabs[0];

    if (!current) {
        return null;
    }

    return (
        <div className="space-y-5">
            <div>
                <h1 className="text-xl font-extrabold text-slate-900">
                    CRM settings
                </h1>
                <p className="text-sm text-slate-500">
                    Everything the CRM lets you add or change lives here.
                </p>
            </div>

            <Tabs
                value={current.value}
                onValueChange={(value) =>
                    setParams({ tab: value }, { replace: true })
                }
            >
                <TabsList aria-label="CRM settings">
                    {tabs.map((tab) => (
                        <TabsTrigger key={tab.value} value={tab.value}>
                            {tab.label}
                        </TabsTrigger>
                    ))}
                </TabsList>
                <TabsContent value={current.value}>
                    {current.content}
                </TabsContent>
            </Tabs>
        </div>
    );
}
