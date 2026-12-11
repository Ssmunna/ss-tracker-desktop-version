export interface CrmLookup {
    id: number;
    name: string;
}

export interface CrmKeyedLookup extends CrmLookup {
    /** Set on system rows (No Source, No Industry) that cannot be removed. */
    key: string | null;
}

export interface CrmLeadStatus extends CrmKeyedLookup {
    color: string;
    is_default: boolean;
    is_won: boolean;
    in_funnel: boolean;
}

export type CrmAppliesTo = 'call' | 'visit' | 'both';

export interface CrmContactStatus extends CrmLookup {
    color: string;
    applies_to: CrmAppliesTo;
    is_connected: boolean;
    is_demo: boolean;
    is_won: boolean;
    closes_lead: boolean;
}

export interface CrmProduct extends CrmLookup {
    price: string | null;
}

/** Everything a CRM screen needs once: the active lists, the caller's CRM role and the agents. */
export interface CrmBootstrap {
    crm_role: string | null;
    lead_sources: CrmKeyedLookup[];
    industries: CrmKeyedLookup[];
    locations: CrmLookup[];
    problem_statements: CrmLookup[];
    lead_statuses: CrmLeadStatus[];
    contact_statuses: CrmContactStatus[];
    products: CrmProduct[];
    resource_categories: CrmLookup[];
    agents: CrmLookup[];
}

/** The URL slug of each dynamic list in CRM Settings. */
export type CrmLookupSlug =
    | 'lead-sources'
    | 'industries'
    | 'locations'
    | 'problem-statements'
    | 'lead-statuses'
    | 'contact-statuses'
    | 'products'
    | 'resource-categories';

/** One row of a dynamic list; the optional fields exist only on the lists that have them. */
export interface CrmLookupRow {
    id: number;
    name: string;
    key?: string | null;
    sort_order: number;
    is_active: boolean;
    in_use_count: number;
    color?: string;
    is_default?: boolean;
    is_won?: boolean;
    in_funnel?: boolean;
    applies_to?: CrmAppliesTo;
    is_connected?: boolean;
    is_demo?: boolean;
    closes_lead?: boolean;
    price?: string | null;
}

export type CrmLookupInput = Partial<
    Omit<CrmLookupRow, 'id' | 'sort_order' | 'in_use_count' | 'key'>
> & { name: string };

export interface CrmMember {
    id: number;
    name: string;
    email: string;
    role: { id: number; name: string } | null;
    is_agent: boolean;
    is_active: boolean;
    leads_count: number;
}

export interface CrmMembersData {
    members: CrmMember[];
    roles: Array<{ id: number; name: string }>;
}

export interface CrmCandidate {
    id: number;
    name: string;
    email: string;
}

export interface CrmRole {
    id: number;
    name: string;
    is_seeded: boolean;
    members_count: number;
    permissions: string[];
}

export interface CrmPermissionGroup {
    group: string;
    permissions: Array<{ name: string; description: string }>;
}

export interface CrmNamed {
    id: number;
    name: string;
}

export interface CrmLead {
    id: number;
    created_at: string;
    lead_source: CrmNamed | null;
    whatsapp_number: string | null;
    telegram_number: string | null;
    phone: string;
    email: string | null;
    business_name: string;
    owner_name: string | null;
    birthday: string | null;
    manager_name: string | null;
    manager_number: string | null;
    /** When and by whom the agent-editable contact fields last changed; `by` is only sent with one lead. */
    contact_updates: Record<
        'owner_name' | 'manager_name' | 'manager_number',
        { at: string | null; by: string | null }
    >;
    location: CrmNamed | null;
    industry: CrmNamed | null;
    problem_statement: CrmNamed | null;
    lead_status: (CrmNamed & { color: string; is_won: boolean }) | null;
    contact_status: (CrmNamed & { color: string }) | null;
    last_contact_type: 'call' | 'visit' | null;
    next_followup_at: string | null;
    is_overdue: boolean;
    note: string | null;
    last_call_duration: number | null;
    sales_value: string | null;
    last_contacted_at: string | null;
    entry_method: 'manual' | 'csv';
    owner: CrmNamed | null;
    /** Sees the lead in their list; every KPI stays with the primary owner. */
    secondary_owner: CrmNamed | null;
    can: { update: boolean; delete: boolean; share: boolean };
}

export interface CrmLeadsMeta {
    current_page: number;
    per_page: number;
    total: number;
    last_page: number;
    /** Leads per lead status id, with every filter applied except the status one. */
    status_counts: Record<string, number>;
}

export interface CrmLeadsPage {
    items: CrmLead[];
    meta: CrmLeadsMeta;
}

export interface CrmLeadFilters {
    search?: string;
    lead_source_id?: string;
    industry_id?: string;
    problem_statement_id?: string;
    contact_status_id?: string;
    'lead_status_id[]'?: string;
    assigned_to?: string;
    followup?: string;
    created_from?: string;
    created_to?: string;
    sort?: string;
    direction?: string;
    page?: number;
    per_page?: number;
}

export type CrmActivityType =
    | 'created'
    | 'imported'
    | 'call'
    | 'visit'
    | 'updated'
    | 'sale'
    | 'assigned'
    | 'secondary_owner'
    | 'reminder_set'
    | 'deleted'
    | 'restored';

export interface CrmActivity {
    id: number;
    type: CrmActivityType;
    user: string | null;
    contact_status: string | null;
    call_duration: number | null;
    is_first_call: boolean;
    is_due_followup: boolean;
    status_from: string | null;
    status_to: string | null;
    followup_at: string | null;
    note: string | null;
    meta: {
        changes?: Array<{
            field: string;
            old: string | null;
            new: string | null;
        }>;
        amount?: string;
        from_name?: string | null;
        to_name?: string | null;
    } | null;
    created_at: string;
}

export interface CrmSale {
    id: number;
    amount: string;
    closed_at: string;
    items: Array<{ product: string | null; quantity: number }>;
}

export interface CrmLeadDetail {
    lead: CrmLead;
    activities: CrmActivity[];
    sales: CrmSale[];
    /** The caller's own open reminders on this lead. */
    reminders: Array<{
        id: number;
        remind_at: string;
        note: string | null;
        is_due: boolean;
    }>;
}

export interface CrmNewLeadInput {
    phone: string;
    business_name: string;
    owner_name?: string;
    whatsapp_number?: string;
    telegram_number?: string;
    email?: string;
    manager_name?: string;
    manager_number?: string;
    birthday?: string;
    location_id?: number;
    lead_source_id?: number;
    industry_id?: number;
    problem_statement_id?: number;
    lead_status_id?: number;
    next_followup_at?: string;
    note?: string;
    assigned_to?: number;
}

/** The only fields the update button can change. */
export interface CrmLeadUpdateInput {
    owner_name?: string | null;
    manager_name?: string | null;
    manager_number?: string | null;
    contact_type?: 'call' | 'visit';
    contact_status_id?: number;
    call_duration?: number;
    lead_status_id?: number;
    problem_statement_id?: number | null;
    next_followup_at?: string | null;
    note?: string;
    sales_value?: number;
    items?: Array<{ product_id: number; quantity: number }>;
}

export interface CrmPhoneCheck {
    phone: string | null;
    exists: boolean;
    owner: string | null;
    business_name: string | null;
}

export type CrmImportStatus =
    'previewed' | 'queued' | 'processing' | 'completed' | 'failed';

export interface CrmImport {
    id: number;
    original_name: string;
    status: CrmImportStatus;
    uploader: string | null;
    agent: string | null;
    total_rows: number;
    valid_rows: number;
    imported_rows: number;
    skipped_duplicates: number;
    failed_rows: number;
    has_error_file: boolean;
    failure_message: string | null;
    created_at: string;
    finished_at: string | null;
    summary: {
        sample: Array<{
            row: number;
            status: 'valid' | 'duplicate' | 'invalid';
            business_name: string;
            phone: string;
            errors: string[];
        }>;
        to_none: {
            industry: Record<string, number>;
            location?: Record<string, number>;
            lead_source: Record<string, number>;
        };
        unknown: {
            lead_status: Record<string, number>;
            contact_status: Record<string, number>;
            problem_statement: Record<string, number>;
        };
    } | null;
}

export interface CrmFollowupCounts {
    today: number;
    overdue: number;
    upcoming: number;
    done: number;
}

export type CrmFollowupTab = 'today' | 'overdue' | 'upcoming' | 'done';

export interface CrmFollowupFilters {
    tab: CrmFollowupTab;
    user_id?: string;
    from?: string;
    to?: string;
    page?: number;
}

/** A row of the "done" tab: a call or visit made on a due follow-up. */
export interface CrmDoneFollowup {
    id: number;
    at: string;
    type: 'call' | 'visit';
    contact_status: { name: string; color: string } | null;
    call_duration: number | null;
    note: string | null;
    lead: { id: number; business_name: string; phone: string };
    agent: string | null;
}

export interface CrmFollowupsPage {
    /** Leads for today/overdue/upcoming, done rows for the done tab. */
    items: Array<CrmLead | CrmDoneFollowup>;
    meta: {
        current_page: number;
        per_page: number;
        total: number;
        last_page: number;
        counts: CrmFollowupCounts;
    };
}

export interface CrmReminder {
    id: number;
    remind_at: string;
    note: string | null;
    is_due: boolean;
    done_at?: string | null;
    closed_reason?: string | null;
    lead: { id: number; business_name: string; phone: string };
}

export interface CrmRemindersPage {
    items: CrmReminder[];
    meta: {
        current_page: number;
        per_page: number;
        total: number;
        last_page: number;
    };
}

export interface CrmActivityRow {
    id: number;
    type: CrmActivityType;
    user: string | null;
    lead: {
        id: number | null;
        business_name: string | null;
        phone: string | null;
    };
    contact_status: string | null;
    call_duration: number | null;
    status_from: string | null;
    status_to: string | null;
    note: string | null;
    meta: CrmActivity['meta'];
    created_at: string;
}

export interface CrmActivitiesPage {
    items: CrmActivityRow[];
    meta: {
        current_page: number;
        per_page: number;
        total: number;
        last_page: number;
    };
}

export interface CrmActivityFilters {
    user_id?: string;
    'type[]'?: string;
    search?: string;
    from?: string;
    to?: string;
    page?: number;
}

export interface CrmFigure {
    done: number;
    target: number | null;
}

export type CrmPerformance = Record<
    | 'calls'
    | 'connected_calls'
    | 'new_calls'
    | 'followup_calls'
    | 'connected_over_2min'
    | 'demos'
    | 'revenue'
    | 'talk_time',
    CrmFigure
>;

export interface CrmTargetRow {
    key: string;
    label: string;
    target: number;
    achieved: number;
    percent: number;
}

export interface CrmRatio {
    value: number | null;
    numerator: number;
    denominator: number;
}

export interface CrmComparisonRow {
    user: { id: number; name: string };
    calls: number;
    connected: number;
    talk_time: number;
    demo_time: number;
    demos: number;
    revenue: number;
    new_clients: number;
    followup_clients: number;
}

export interface CrmFunnelStep {
    id: number | null;
    name: string;
    color: string;
    count: number;
    conversion: number | null;
}

export interface CrmDashboard {
    filters: { date: string; from: string; to: string; user_ids: number[] };
    widgets: {
        today?: CrmPerformance;
        month?: CrmPerformance;
        targets?: CrmTargetRow[];
        ratios?: Record<'ccr' | 'dcr' | 'lsr' | 'tar', CrmRatio>;
        comparison?: CrmComparisonRow[];
        funnel?: { total: number; steps: CrmFunnelStep[] };
        followups?: {
            today: number;
            overdue: number;
            reminders_due: Array<{
                id: number;
                remind_at: string;
                note: string | null;
                lead: { id: number; business_name: string };
            }>;
        };
    };
}

export interface CrmDashboardFilters {
    from?: string;
    to?: string;
    'user_ids[]'?: string[];
    lead_source_id?: string;
    industry_id?: string;
    problem_statement_id?: string;
    comparison_period?: string;
    funnel_scope?: string;
}

export interface CrmKpiOverview {
    period: 'daily' | 'monthly';
    agents: Array<{
        id: number;
        name: string;
        targets: Record<string, number>;
    }>;
    metrics: Array<{ key: string; label: string }>;
    products: Array<{ id: number; name: string }>;
}

export interface CrmKpiHistoryRow {
    id: number;
    period: string;
    metric: string;
    label: string;
    value: number;
    effective_from: string;
}

export interface CrmKpiSaveInput {
    period: 'daily' | 'monthly';
    effective_from?: string;
    targets: Array<{
        metric: string;
        product_id?: number | null;
        value: number;
    }>;
}

export interface CrmReportFilters {
    from?: string;
    to?: string;
    date?: string;
    month?: string;
    group_by?: string;
    metric?: string;
    'user_ids[]'?: string[];
    lead_source_id?: string;
    industry_id?: string;
    problem_statement_id?: string;
    lead_status_id?: string;
}

export type CrmFollowupState =
    'done_on_time' | 'done_late' | 'missed' | 'overdue' | 'pending';

export interface CrmFollowupsReport {
    range: { from: string; to: string };
    summary: Array<{
        user: CrmNamed;
        due: number;
        done_on_time: number;
        done_late: number;
        missed: number;
        pending: number;
        on_time_percent: number | null;
    }>;
    total: {
        due: number;
        done_on_time: number;
        done_late: number;
        missed: number;
        pending: number;
        on_time_percent: number | null;
    };
    list: Array<{
        due_at: string;
        lead_id: number | null;
        business_name: string | null;
        phone: string | null;
        agent: string;
        state: CrmFollowupState;
        resolved_at: string | null;
        note: string | null;
    }>;
    list_truncated: boolean;
}

export interface CrmDayNumbers {
    calls: number;
    connected_calls: number;
    new_calls: number;
    followup_calls: number;
    connected_over_2min: number;
    demos: number;
    revenue: number;
    talk_time: number;
    demo_time: number;
    sales: number;
}

export interface CrmTodayReport {
    date: string;
    is_holiday: boolean;
    agents: Array<
        CrmDayNumbers & {
            user: CrmNamed;
            targets: Record<string, { target: number; percent: number }>;
        }
    >;
    total: CrmDayNumbers;
    activities: Array<{
        time: string;
        agent: string;
        lead_id: number;
        business_name: string | null;
        type: 'call' | 'visit';
        status: string | null;
        is_demo: boolean;
        duration: number | null;
        lead_status: string | null;
        note: string | null;
    }>;
    activities_truncated: boolean;
    sales: Array<{
        agent: string;
        lead_id: number;
        business_name: string | null;
        amount: number;
        items: string;
    }>;
    leads_added: Array<{
        lead_id: number;
        business_name: string;
        phone: string;
        source: string | null;
        agent: string | null;
    }>;
}

export interface CrmMonthlyAgent {
    user: CrmNamed;
    calls: number;
    connected_calls: number;
    followup_calls: number;
    talk_time: number;
    demo_time: number;
    demos: number;
    revenue: number;
    sales: number;
    tar: number | null;
    targets: CrmTargetRow[];
}

export interface CrmMonthlyReport {
    month: string;
    agents: CrmMonthlyAgent[];
    total: CrmMonthlyAgent;
    days: Array<
        CrmDayNumbers & {
            date: string;
            is_holiday: boolean;
            met: boolean | null;
        }
    >;
    sales: Array<{
        date: string;
        agent: string;
        lead_id: number;
        business_name: string | null;
        amount: number;
        items: string;
    }>;
    product_totals: Array<{ product: string; quantity: number }>;
}

export interface CrmBreakdownRow {
    id: number;
    name: string;
    leads: number;
    connected: number;
    demos: number;
    sales: number;
    revenue: number;
}

export interface CrmPerformanceReport {
    range: { from: string; to: string; group_by: string; metric: string };
    agents: Array<{
        user: CrmNamed;
        calls: number;
        connected_calls: number;
        talk_time: number;
        demo_time: number;
        demos: number;
        revenue: number;
        new_clients: number;
        followup_clients: number;
        ratios: Record<'ccr' | 'dcr' | 'lsr' | 'tar', number | null>;
    }>;
    total: CrmDayNumbers & {
        new_clients: number;
        followup_clients: number;
        ratios: Record<'ccr' | 'dcr' | 'lsr' | 'tar', number | null>;
    };
    trend: {
        labels: string[];
        series: Array<{ user: CrmNamed; values: number[] }>;
    };
    funnel: { total: number; steps: CrmFunnelStep[] };
    by_source: CrmBreakdownRow[];
    by_industry: CrmBreakdownRow[];
}

export type CrmResourceType =
    'live_document' | 'youtube' | 'link' | 'file' | 'text';

export interface CrmResource {
    id: number;
    title: string;
    description: string | null;
    type: CrmResourceType;
    category: CrmNamed | null;
    url: string | null;
    embed_url: string | null;
    thumbnail: string | null;
    file_name: string | null;
    file_size: number | null;
    mime: string | null;
    previewable: boolean;
    body: string | null;
    audience: 'all' | 'roles';
    roles: CrmNamed[];
    is_pinned: boolean;
    is_new: boolean;
    created_by: string | null;
    created_at: string;
}

export interface CrmResourcesPage {
    items: CrmResource[];
    meta: {
        current_page: number;
        per_page: number;
        total: number;
        last_page: number;
    };
}

export interface CrmResourceFilters {
    search?: string;
    category_id?: string;
    type?: string;
    created_by?: string;
    from?: string;
    to?: string;
    pinned?: string;
    page?: number;
}

export interface CrmResourceViewer {
    user: string | null;
    views: number;
    last_viewed_at: string;
}

/** The CRM's weekly days off (0 = Sunday ... 6 = Saturday). */
export interface CrmWeekend {
    weekly_holidays: number[];
    /** True until the CRM sets its own days off. */
    follows_company: boolean;
    company_weekly_holidays: number[];
}
