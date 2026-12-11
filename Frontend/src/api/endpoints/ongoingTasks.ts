import { type ApiMeta, baseApi } from '../baseApi';
import type {
    OngoingList,
    OngoingProject,
    OngoingSettings,
    OngoingTask,
    OngoingTaskInput,
    ProjectCustomer,
    ProjectCustomerInput,
    ProjectCustomerRowsPage,
    ProjectCustomersPage,
    ProjectOngoingTasks,
} from '../ongoing-types';

export const ongoingTasksApi = baseApi.injectEndpoints({
    endpoints: (build) => ({
        /** All ongoing tasks of a month across projects, with who created each. */
        getOngoingList: build.query<
            OngoingList,
            {
                month?: string;
                project_id?: string;
                developer_id?: string;
                created_by?: string;
                customer_id?: string;
                status?: string;
            }
        >({
            query: (params) => ({ url: '/manage/ongoing-tasks', params }),
            providesTags: ['OngoingTask'],
        }),
        /** Manager and permitted-employee view of one project's ongoing tasks. */
        getOngoingProject: build.query<
            OngoingProject,
            { projectId: number; month?: string }
        >({
            query: ({ projectId, month }) => ({
                url: `/manage/projects/${projectId}/ongoing`,
                params: month ? { month } : undefined,
            }),
            providesTags: ['OngoingTask'],
        }),
        updateOngoing: build.mutation<
            OngoingSettings,
            { projectId: number; enabled?: boolean; weight?: number | null }
        >({
            query: ({ projectId, ...body }) => ({
                url: `/manage/projects/${projectId}/ongoing`,
                method: 'PATCH',
                body,
            }),
            invalidatesTags: ['OngoingTask', 'Kpi'],
        }),
        setOngoingMembers: build.mutation<
            OngoingSettings,
            { projectId: number; developer_ids: number[] }
        >({
            query: ({ projectId, ...body }) => ({
                url: `/manage/projects/${projectId}/ongoing/members`,
                method: 'PUT',
                body,
            }),
            invalidatesTags: ['OngoingTask'],
        }),
        saveOngoingTask: build.mutation<
            OngoingTask,
            { projectId: number; id?: number } & OngoingTaskInput
        >({
            query: ({ projectId, id, ...body }) => ({
                url: id
                    ? `/manage/ongoing-tasks/${id}`
                    : `/manage/projects/${projectId}/ongoing/tasks`,
                method: id ? 'PATCH' : 'POST',
                body,
            }),
            invalidatesTags: ['OngoingTask'],
        }),
        deleteOngoingTask: build.mutation<{ message: string }, number>({
            query: (id) => ({
                url: `/manage/ongoing-tasks/${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: ['OngoingTask'],
        }),
        carryOverOngoingTask: build.mutation<OngoingTask, number>({
            query: (id) => ({
                url: `/manage/ongoing-tasks/${id}/carry-over`,
                method: 'POST',
            }),
            invalidatesTags: ['OngoingTask'],
        }),
        carryOverOngoingMonth: build.mutation<
            { carried_over: number },
            { projectId: number; month: string; developer_id?: number }
        >({
            query: ({ projectId, ...body }) => ({
                url: `/manage/projects/${projectId}/ongoing/carry-over`,
                method: 'POST',
                body,
            }),
            invalidatesTags: ['OngoingTask'],
        }),
        setOngoingDefaultWeight: build.mutation<
            { default_weight: number },
            { default_weight: number }
        >({
            query: (body) => ({
                url: '/manage/ongoing-tasks/default-weight',
                method: 'PATCH',
                body,
            }),
            invalidatesTags: ['OngoingTask'],
        }),

        /** The employee's own ongoing tasks of a project they belong to. */
        getProjectOngoingTasks: build.query<
            ProjectOngoingTasks,
            { projectId: number; month?: string }
        >({
            query: ({ projectId, month }) => ({
                url: `/projects/${projectId}/ongoing-tasks`,
                params: month ? { month } : undefined,
            }),
            providesTags: ['OngoingTask'],
        }),
        /** A team member adds, edits or deletes an ongoing task (their own, once created). */
        saveMyOngoingTask: build.mutation<
            OngoingTask,
            { projectId: number; id?: number } & OngoingTaskInput
        >({
            query: ({ projectId, id, ...body }) => ({
                url: id
                    ? `/ongoing-tasks/${id}`
                    : `/projects/${projectId}/ongoing-tasks`,
                method: id ? 'PATCH' : 'POST',
                body,
            }),
            invalidatesTags: ['OngoingTask'],
        }),
        /** A project's customers, searched on the server (`manage` or an ongoing team member). */
        getProjectCustomers: build.query<
            ProjectCustomersPage,
            {
                projectId: number;
                scope: 'manage' | 'mine';
                search?: string;
                page?: number;
            }
        >({
            query: ({ projectId, scope, ...params }) => ({
                url:
                    scope === 'mine'
                        ? `/projects/${projectId}/ongoing-customers`
                        : `/manage/projects/${projectId}/customers`,
                params,
            }),
            transformResponse: (items: ProjectCustomer[], meta) => ({
                items,
                meta: (meta as ApiMeta | undefined)
                    ?.envelope as ProjectCustomersPage['meta'],
            }),
            providesTags: ['ProjectCustomer'],
        }),
        /** Every customer across projects, for the Customers page. */
        getAllProjectCustomers: build.query<
            ProjectCustomerRowsPage,
            { project_id?: string; search?: string; page?: number }
        >({
            query: (params) => ({ url: '/manage/project-customers', params }),
            transformResponse: (
                items: ProjectCustomerRowsPage['items'],
                meta,
            ) => ({
                items,
                meta: (meta as ApiMeta | undefined)
                    ?.envelope as ProjectCustomerRowsPage['meta'],
            }),
            providesTags: ['ProjectCustomer'],
        }),
        saveProjectCustomer: build.mutation<
            ProjectCustomer,
            {
                projectId: number;
                scope: 'manage' | 'mine';
                id?: number;
            } & ProjectCustomerInput
        >({
            query: ({ projectId, scope, id, ...body }) => ({
                url: id
                    ? `/manage/project-customers/${id}`
                    : scope === 'mine'
                      ? `/projects/${projectId}/ongoing-customers`
                      : `/manage/projects/${projectId}/customers`,
                method: id ? 'PATCH' : 'POST',
                body,
            }),
            invalidatesTags: ['ProjectCustomer'],
        }),
        deleteProjectCustomer: build.mutation<{ message: string }, number>({
            query: (id) => ({
                url: `/manage/project-customers/${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: ['ProjectCustomer', 'OngoingTask'],
        }),
        deleteMyOngoingTask: build.mutation<{ message: string }, number>({
            query: (id) => ({
                url: `/ongoing-tasks/${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: ['OngoingTask'],
        }),
        /** For a permitted employee: the switch of a project they belong to. */
        toggleOngoingFeature: build.mutation<
            { enabled: boolean; is_member: boolean; has_open_work: boolean },
            { projectId: number; enabled: boolean }
        >({
            query: ({ projectId, enabled }) => ({
                url: `/projects/${projectId}/ongoing`,
                method: 'PATCH',
                body: { enabled },
            }),
            invalidatesTags: ['OngoingTask', 'Project'],
        }),
    }),
});

export const {
    useGetOngoingListQuery,
    useGetOngoingProjectQuery,
    useUpdateOngoingMutation,
    useSetOngoingMembersMutation,
    useSaveOngoingTaskMutation,
    useDeleteOngoingTaskMutation,
    useCarryOverOngoingTaskMutation,
    useCarryOverOngoingMonthMutation,
    useSetOngoingDefaultWeightMutation,
    useGetProjectOngoingTasksQuery,
    useSaveMyOngoingTaskMutation,
    useDeleteMyOngoingTaskMutation,
    useGetProjectCustomersQuery,
    useGetAllProjectCustomersQuery,
    useSaveProjectCustomerMutation,
    useDeleteProjectCustomerMutation,
    useToggleOngoingFeatureMutation,
} = ongoingTasksApi;
