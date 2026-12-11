import type { CrmLookupSlug } from '@/api/crm-types';

export interface LookupFlag {
    key:
        | 'is_default'
        | 'is_won'
        | 'in_funnel'
        | 'is_connected'
        | 'is_demo'
        | 'closes_lead';
    label: string;
    hint: string;
}

export interface LookupConfig {
    slug: CrmLookupSlug;
    tab: string;
    singular: string;
    description: string;
    color?: boolean;
    price?: boolean;
    appliesTo?: boolean;
    flags?: LookupFlag[];
}

export const LOOKUPS: LookupConfig[] = [
    {
        slug: 'lead-sources',
        tab: 'Lead Sources',
        singular: 'lead source',
        description:
            'Where a lead came from (Facebook Ads, Referral, ...). Leads with no source go to "No Source".',
    },
    {
        slug: 'industries',
        tab: 'Industries',
        singular: 'industry',
        description:
            'The business type of a lead. Leads with no industry go to "No Industry".',
    },
    {
        slug: 'locations',
        tab: 'Locations',
        singular: 'location',
        description:
            'Where a lead is. Agents pick one when adding a lead, and it is a dropdown in the import file.',
    },
    {
        slug: 'problem-statements',
        tab: 'Problem Statements',
        singular: 'problem statement',
        description:
            'The problem a lead says they have. Agents pick one when updating a lead.',
    },
    {
        slug: 'lead-statuses',
        tab: 'Lead Statuses',
        singular: 'lead status',
        description:
            'Where a lead is in the funnel. The order here is the funnel order on the dashboard.',
        color: true,
        flags: [
            {
                key: 'is_default',
                label: 'Default',
                hint: 'New leads start with this status. Exactly one.',
            },
            {
                key: 'is_won',
                label: 'Sale',
                hint: 'Moving a lead here records a sale and asks for the sales value.',
            },
            {
                key: 'in_funnel',
                label: 'In funnel',
                hint: 'Shown as a step of the Sales Funnel widget.',
            },
        ],
    },
    {
        slug: 'contact-statuses',
        tab: 'Call / Visit Statuses',
        singular: 'call / visit status',
        description:
            'The result of a call or a visit. The flags decide which dashboard numbers it counts in.',
        color: true,
        appliesTo: true,
        flags: [
            {
                key: 'is_connected',
                label: 'Connected',
                hint: 'Counts in Connected Calls and talk time.',
            },
            {
                key: 'is_demo',
                label: 'Demo / Client Meet',
                hint: 'Counts in the Demo numbers.',
            },
            {
                key: 'is_won',
                label: 'Won',
                hint: 'Picking it turns the update into a closed sale.',
            },
            {
                key: 'closes_lead',
                label: 'Closes the lead',
                hint: 'Clears the follow-up date (for example "Not a lead").',
            },
        ],
    },
    {
        slug: 'resource-categories',
        tab: 'Resource Categories',
        singular: 'resource category',
        description:
            'Groups the resources shared in RMS (Sales Script, Price List, ...).',
    },
    {
        slug: 'products',
        tab: 'Products',
        singular: 'product',
        description:
            'What is sold. Picked when a sale is closed, and can have its own KPI target.',
        price: true,
    },
];

export const lookupConfig = (slug: CrmLookupSlug) =>
    LOOKUPS.find((lookup) => lookup.slug === slug)!;
