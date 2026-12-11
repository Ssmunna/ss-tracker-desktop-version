import { baseApi } from '../baseApi';
import type {
    CrmResource,
    CrmResourceFilters,
    CrmResourceViewer,
    CrmResourcesPage,
    CrmFollowupsReport,
    CrmMonthlyReport,
    CrmPerformanceReport,
    CrmReportFilters,
    CrmTodayReport,
    CrmDashboard,
    CrmDashboardFilters,
    CrmKpiHistoryRow,
    CrmKpiOverview,
    CrmKpiSaveInput,
    CrmActivitiesPage,
    CrmActivityFilters,
    CrmActivityRow,
    CrmBootstrap,
    CrmDoneFollowup,
    CrmFollowupFilters,
    CrmFollowupsPage,
    CrmReminder,
    CrmRemindersPage,
    CrmLeadDetail,
    CrmLeadFilters,
    CrmLeadUpdateInput,
    CrmLeadsMeta,
    CrmLeadsPage,
    CrmNewLeadInput,
    CrmPhoneCheck,
    CrmImport,
    CrmLead,
    CrmCandidate,
    CrmLookupInput,
    CrmLookupRow,
    CrmLookupSlug,
    CrmWeekend,
    CrmMembersData,
    CrmPermissionGroup,
    CrmRole,
} from '../crm-types';

interface Message {
    message: string;
}

export const crmApi = baseApi.injectEndpoints({
    endpoints: (build) => ({
        getCrmBootstrap: build.query<CrmBootstrap, void>({
            query: () => '/crm/bootstrap',
            providesTags: ['CrmBootstrap'],
        }),

        getCrmWeekend: build.query<CrmWeekend, void>({
            query: () => '/crm/settings/weekend',
            providesTags: ['CrmWeekend'],
        }),
        saveCrmWeekend: build.mutation<
            Message & CrmWeekend,
            { weekly_holidays: number[] | null }
        >({
            query: (body) => ({
                url: '/crm/settings/weekend',
                method: 'PUT',
                body,
            }),
            // Targets and the reports skip the days off, so everything that shows them refreshes.
            invalidatesTags: ['CrmWeekend', 'CrmKpi'],
        }),
        getCrmLookup: build.query<{ items: CrmLookupRow[] }, CrmLookupSlug>({
            query: (slug) => `/crm/settings/${slug}`,
            providesTags: (_result, _error, slug) => [
                { type: 'CrmLookup', id: slug },
            ],
        }),
        saveCrmLookup: build.mutation<
            Message,
            { slug: CrmLookupSlug; id?: number } & CrmLookupInput
        >({
            query: ({ slug, id, ...body }) => ({
                url: id
                    ? `/crm/settings/${slug}/${id}`
                    : `/crm/settings/${slug}`,
                method: id ? 'PUT' : 'POST',
                body,
            }),
            // A new default or sale status changes other rows too, so reload the whole list.
            invalidatesTags: (_result, _error, { slug }) => [
                { type: 'CrmLookup', id: slug },
                'CrmBootstrap',
            ],
        }),
        reorderCrmLookup: build.mutation<
            Message,
            { slug: CrmLookupSlug; ids: number[] }
        >({
            query: ({ slug, ids }) => ({
                url: `/crm/settings/${slug}/reorder`,
                method: 'PUT',
                body: { ids },
            }),
            invalidatesTags: (_result, _error, { slug }) => [
                { type: 'CrmLookup', id: slug },
                'CrmBootstrap',
            ],
        }),
        deleteCrmLookup: build.mutation<
            Message,
            { slug: CrmLookupSlug; id: number }
        >({
            query: ({ slug, id }) => ({
                url: `/crm/settings/${slug}/${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: (_result, _error, { slug }) => [
                { type: 'CrmLookup', id: slug },
                'CrmBootstrap',
            ],
        }),

        getCrmLeads: build.query<CrmLeadsPage, CrmLeadFilters>({
            query: (filters) => ({
                url: '/crm/leads',
                params: Object.fromEntries(
                    Object.entries(filters).filter(
                        ([, value]) => value !== undefined && value !== '',
                    ),
                ),
            }),
            transformResponse: (items: CrmLead[], meta) => ({
                items,
                meta: (meta as { envelope?: unknown } | undefined)
                    ?.envelope as CrmLeadsMeta,
            }),
            providesTags: ['CrmLead'],
        }),
        getCrmLead: build.query<CrmLeadDetail, number>({
            query: (id) => `/crm/leads/${id}`,
            providesTags: ['CrmLead'],
        }),
        checkCrmPhone: build.query<CrmPhoneCheck, string>({
            query: (phone) => ({
                url: '/crm/leads/check-phone',
                params: { phone },
            }),
        }),
        addCrmLead: build.mutation<
            Message & { lead: CrmLead },
            CrmNewLeadInput
        >({
            query: (body) => ({ url: '/crm/leads', method: 'POST', body }),
            invalidatesTags: ['CrmLead'],
        }),
        updateCrmLead: build.mutation<
            Message & { lead: CrmLead },
            { id: number } & CrmLeadUpdateInput
        >({
            query: ({ id, ...body }) => ({
                url: `/crm/leads/${id}/updates`,
                method: 'POST',
                body,
            }),
            // Updating a lead can complete its due reminders, so the pop-up and the lists refresh too.
            invalidatesTags: ['CrmLead', 'CrmReminder'],
        }),
        assignCrmLeads: build.mutation<
            Message & { changed: number },
            { lead_ids: number[]; assigned_to: number }
        >({
            query: (body) => ({
                url: '/crm/leads/assign',
                method: 'PUT',
                body,
            }),
            invalidatesTags: ['CrmLead', 'CrmMember'],
        }),
        transferCrmLead: build.mutation<
            Message,
            { id: number; assigned_to: number }
        >({
            query: ({ id, ...body }) => ({
                url: `/crm/leads/${id}/transfer`,
                method: 'POST',
                body,
            }),
            invalidatesTags: ['CrmLead', 'CrmMember', 'CrmReminder'],
        }),
        setCrmSecondaryOwner: build.mutation<
            Message,
            { id: number; user_id: number | null }
        >({
            query: ({ id, ...body }) => ({
                url: `/crm/leads/${id}/secondary-owner`,
                method: 'PUT',
                body,
            }),
            invalidatesTags: ['CrmLead'],
        }),
        deleteCrmLead: build.mutation<Message, number>({
            query: (id) => ({ url: `/crm/leads/${id}`, method: 'DELETE' }),
            invalidatesTags: ['CrmLead', 'CrmMember'],
        }),

        previewCrmImport: build.mutation<{ import: CrmImport }, File>({
            query: (file) => {
                const body = new FormData();
                body.append('file', file);

                return { url: '/crm/imports/preview', method: 'POST', body };
            },
            invalidatesTags: ['CrmImport'],
        }),
        confirmCrmImport: build.mutation<
            Message & { import: CrmImport },
            { id: number; assigned_to: number }
        >({
            query: ({ id, ...body }) => ({
                url: `/crm/imports/${id}/confirm`,
                method: 'POST',
                body,
            }),
            invalidatesTags: ['CrmImport'],
        }),
        getCrmImport: build.query<{ import: CrmImport }, number>({
            query: (id) => `/crm/imports/${id}`,
            providesTags: ['CrmImport'],
        }),
        getCrmImports: build.query<{ imports: CrmImport[] }, void>({
            query: () => '/crm/imports',
            providesTags: ['CrmImport'],
        }),

        getCrmFollowups: build.query<CrmFollowupsPage, CrmFollowupFilters>({
            query: (params) => ({
                url: '/crm/followups',
                params: Object.fromEntries(
                    Object.entries(params).filter(
                        ([, value]) => value !== undefined && value !== '',
                    ),
                ),
            }),
            transformResponse: (
                items: CrmFollowupsPage['items'] & CrmDoneFollowup[],
                meta,
            ) => ({
                items,
                meta: (meta as { envelope?: unknown } | undefined)
                    ?.envelope as CrmFollowupsPage['meta'],
            }),
            providesTags: ['CrmLead'],
        }),
        getCrmFollowupBadge: build.query<
            { today: number; overdue: number; total: number },
            void
        >({
            query: () => '/crm/followups/badge',
            providesTags: ['CrmLead'],
        }),

        getCrmReminders: build.query<
            CrmRemindersPage,
            { status: 'due' | 'upcoming' | 'done'; page?: number }
        >({
            query: (params) => ({ url: '/crm/reminders', params }),
            transformResponse: (items: CrmReminder[], meta) => ({
                items,
                meta: (meta as { envelope?: unknown } | undefined)
                    ?.envelope as CrmRemindersPage['meta'],
            }),
            providesTags: ['CrmReminder'],
        }),
        addCrmReminder: build.mutation<
            Message,
            { leadId: number; remind_at: string; note?: string }
        >({
            query: ({ leadId, ...body }) => ({
                url: `/crm/leads/${leadId}/reminders`,
                method: 'POST',
                body,
            }),
            invalidatesTags: ['CrmReminder', 'CrmLead'],
        }),
        snoozeCrmReminder: build.mutation<
            Message,
            { id: number; minutes: 10 | 30 | 60 }
        >({
            query: ({ id, minutes }) => ({
                url: `/crm/reminders/${id}/snooze`,
                method: 'POST',
                body: { minutes },
            }),
            invalidatesTags: ['CrmReminder', 'CrmLead'],
        }),
        doneCrmReminder: build.mutation<Message, number>({
            query: (id) => ({
                url: `/crm/reminders/${id}/done`,
                method: 'POST',
            }),
            invalidatesTags: ['CrmReminder', 'CrmLead'],
        }),
        deleteCrmReminder: build.mutation<Message, number>({
            query: (id) => ({ url: `/crm/reminders/${id}`, method: 'DELETE' }),
            invalidatesTags: ['CrmReminder', 'CrmLead'],
        }),

        getCrmActivities: build.query<CrmActivitiesPage, CrmActivityFilters>({
            query: (params) => ({
                url: '/crm/activities',
                params: Object.fromEntries(
                    Object.entries(params).filter(
                        ([, value]) => value !== undefined && value !== '',
                    ),
                ),
            }),
            transformResponse: (items: CrmActivityRow[], meta) => ({
                items,
                meta: (meta as { envelope?: unknown } | undefined)
                    ?.envelope as CrmActivitiesPage['meta'],
            }),
            providesTags: ['CrmLead'],
        }),

        getCrmDashboard: build.query<CrmDashboard, CrmDashboardFilters>({
            query: (params) => ({
                url: '/crm/dashboard',
                params: Object.fromEntries(
                    Object.entries(params).filter(
                        ([, value]) => value !== undefined && value !== '',
                    ),
                ),
            }),
            providesTags: ['CrmLead', 'CrmReminder', 'CrmKpi'],
        }),
        getCrmKpiTargets: build.query<CrmKpiOverview, 'daily' | 'monthly'>({
            query: (period) => ({
                url: '/crm/kpi-targets',
                params: { period },
            }),
            providesTags: ['CrmKpi'],
        }),
        getCrmKpiHistory: build.query<{ history: CrmKpiHistoryRow[] }, number>({
            query: (id) => `/crm/kpi-targets/${id}/history`,
            providesTags: ['CrmKpi'],
        }),
        saveCrmKpiTargets: build.mutation<
            Message,
            CrmKpiSaveInput & { userId?: number; all?: boolean }
        >({
            query: ({ userId, all, ...body }) =>
                userId
                    ? { url: `/crm/kpi-targets/${userId}`, method: 'PUT', body }
                    : {
                          url: '/crm/kpi-targets/bulk',
                          method: 'POST',
                          body: { ...body, all: all ?? true },
                      },
            invalidatesTags: ['CrmKpi'],
        }),

        getCrmFollowupsReport: build.query<
            CrmFollowupsReport,
            CrmReportFilters
        >({
            query: (params) => ({
                url: '/crm/reports/followups',
                params: Object.fromEntries(
                    Object.entries(params).filter(
                        ([, value]) => value !== undefined && value !== '',
                    ),
                ),
            }),
            providesTags: ['CrmLead', 'CrmKpi'],
        }),
        getCrmTodayReport: build.query<CrmTodayReport, CrmReportFilters>({
            query: (params) => ({
                url: '/crm/reports/today',
                params: Object.fromEntries(
                    Object.entries(params).filter(
                        ([, value]) => value !== undefined && value !== '',
                    ),
                ),
            }),
            providesTags: ['CrmLead', 'CrmKpi'],
        }),
        getCrmMonthlyReport: build.query<CrmMonthlyReport, CrmReportFilters>({
            query: (params) => ({
                url: '/crm/reports/monthly',
                params: Object.fromEntries(
                    Object.entries(params).filter(
                        ([, value]) => value !== undefined && value !== '',
                    ),
                ),
            }),
            providesTags: ['CrmLead', 'CrmKpi'],
        }),
        getCrmPerformanceReport: build.query<
            CrmPerformanceReport,
            CrmReportFilters
        >({
            query: (params) => ({
                url: '/crm/reports/performance',
                params: Object.fromEntries(
                    Object.entries(params).filter(
                        ([, value]) => value !== undefined && value !== '',
                    ),
                ),
            }),
            providesTags: ['CrmLead', 'CrmKpi'],
        }),

        getCrmResources: build.query<CrmResourcesPage, CrmResourceFilters>({
            query: (params) => ({
                url: '/crm/resources',
                params: Object.fromEntries(
                    Object.entries(params).filter(
                        ([, value]) => value !== undefined && value !== '',
                    ),
                ),
            }),
            transformResponse: (items: CrmResource[], meta) => ({
                items,
                meta: (meta as { envelope?: unknown } | undefined)
                    ?.envelope as CrmResourcesPage['meta'],
            }),
            providesTags: ['CrmResource'],
        }),
        getCrmResource: build.query<{ resource: CrmResource }, number>({
            query: (id) => `/crm/resources/${id}`,
            // Opening a resource marks it seen, so the list's "New" badge has to refresh.
            providesTags: ['CrmResource'],
        }),
        getCrmResourceViewers: build.query<
            { viewers: CrmResourceViewer[] },
            number
        >({
            query: (id) => `/crm/resources/${id}/viewers`,
        }),
        saveCrmResource: build.mutation<
            { message: string; resource: CrmResource },
            { id?: number; form: FormData }
        >({
            query: ({ id, form }) => ({
                url: id ? `/crm/resources/${id}` : '/crm/resources',
                method: 'POST',
                body: form,
            }),
            invalidatesTags: ['CrmResource'],
        }),
        pinCrmResource: build.mutation<
            Message,
            { id: number; is_pinned: boolean }
        >({
            query: ({ id, is_pinned }) => ({
                url: `/crm/resources/${id}/pin`,
                method: 'PUT',
                body: { is_pinned },
            }),
            invalidatesTags: ['CrmResource'],
        }),
        deleteCrmResource: build.mutation<Message, number>({
            query: (id) => ({ url: `/crm/resources/${id}`, method: 'DELETE' }),
            invalidatesTags: ['CrmResource'],
        }),

        getCrmMembers: build.query<CrmMembersData, void>({
            query: () => '/crm/members',
            providesTags: ['CrmMember'],
        }),
        getCrmCandidates: build.query<{ candidates: CrmCandidate[] }, string>({
            query: (search) => ({
                url: '/crm/members/candidates',
                params: search ? { search } : undefined,
            }),
            providesTags: ['CrmMember'],
        }),
        addCrmMember: build.mutation<
            Message,
            { user_id: number; role_id: number }
        >({
            query: (body) => ({ url: '/crm/members', method: 'POST', body }),
            invalidatesTags: ['CrmMember', 'CrmRole', 'CrmBootstrap'],
        }),
        changeCrmMember: build.mutation<
            Message,
            { id: number; role_id: number }
        >({
            query: ({ id, ...body }) => ({
                url: `/crm/members/${id}`,
                method: 'PUT',
                body,
            }),
            invalidatesTags: ['CrmMember', 'CrmRole', 'CrmBootstrap'],
        }),
        removeCrmMember: build.mutation<
            Message,
            { id: number; reassign_to?: number }
        >({
            query: ({ id, ...body }) => ({
                url: `/crm/members/${id}`,
                method: 'DELETE',
                body,
            }),
            invalidatesTags: ['CrmMember', 'CrmRole', 'CrmBootstrap'],
        }),

        getCrmRoles: build.query<{ roles: CrmRole[] }, void>({
            query: () => '/crm/roles',
            providesTags: ['CrmRole'],
        }),
        getCrmPermissions: build.query<{ groups: CrmPermissionGroup[] }, void>({
            query: () => '/crm/permissions',
        }),
        saveCrmRole: build.mutation<
            Message,
            { id?: number; name?: string; permissions: string[] }
        >({
            query: ({ id, ...body }) => ({
                url: id ? `/crm/roles/${id}` : '/crm/roles',
                method: id ? 'PUT' : 'POST',
                body,
            }),
            // Permissions are read from the user's own role, so the signed-in user's list can change.
            invalidatesTags: ['CrmRole', 'CrmMember', 'Me'],
        }),
        deleteCrmRole: build.mutation<Message, number>({
            query: (id) => ({ url: `/crm/roles/${id}`, method: 'DELETE' }),
            invalidatesTags: ['CrmRole', 'CrmMember'],
        }),
    }),
});

export const {
    useGetCrmBootstrapQuery,
    useGetCrmLookupQuery,
    useSaveCrmLookupMutation,
    useReorderCrmLookupMutation,
    useDeleteCrmLookupMutation,
    useGetCrmLeadsQuery,
    useGetCrmLeadQuery,
    useLazyCheckCrmPhoneQuery,
    useAddCrmLeadMutation,
    useUpdateCrmLeadMutation,
    useGetCrmWeekendQuery,
    useSaveCrmWeekendMutation,
    useAssignCrmLeadsMutation,
    useTransferCrmLeadMutation,
    useSetCrmSecondaryOwnerMutation,
    useDeleteCrmLeadMutation,
    usePreviewCrmImportMutation,
    useConfirmCrmImportMutation,
    useGetCrmImportQuery,
    useGetCrmImportsQuery,
    useGetCrmFollowupsQuery,
    useGetCrmFollowupBadgeQuery,
    useGetCrmRemindersQuery,
    useAddCrmReminderMutation,
    useSnoozeCrmReminderMutation,
    useDoneCrmReminderMutation,
    useDeleteCrmReminderMutation,
    useGetCrmActivitiesQuery,
    useGetCrmDashboardQuery,
    useGetCrmKpiTargetsQuery,
    useGetCrmKpiHistoryQuery,
    useSaveCrmKpiTargetsMutation,
    useGetCrmFollowupsReportQuery,
    useGetCrmTodayReportQuery,
    useGetCrmMonthlyReportQuery,
    useGetCrmPerformanceReportQuery,
    useGetCrmResourcesQuery,
    useGetCrmResourceQuery,
    useGetCrmResourceViewersQuery,
    useSaveCrmResourceMutation,
    usePinCrmResourceMutation,
    useDeleteCrmResourceMutation,
    useGetCrmMembersQuery,
    useGetCrmCandidatesQuery,
    useAddCrmMemberMutation,
    useChangeCrmMemberMutation,
    useRemoveCrmMemberMutation,
    useGetCrmRolesQuery,
    useGetCrmPermissionsQuery,
    useSaveCrmRoleMutation,
    useDeleteCrmRoleMutation,
} = crmApi;
