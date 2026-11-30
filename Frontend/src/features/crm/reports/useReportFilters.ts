import type { CrmReportFilters } from '@/api/crm-types';
import { useUrlParams } from '@/hooks/useUrlParams';

/** The filters every report shares, read from and written to the address bar. */
export function useReportFilters(extra: Record<string, string> = {}) {
    const { params, set, reset } = useUrlParams();
    const agent = params.get('agent') ?? '';
    const filters: CrmReportFilters = {
        'user_ids[]': agent ? [agent] : undefined,
        lead_source_id: params.get('source') ?? '',
        industry_id: params.get('industry') ?? '',
        problem_statement_id: params.get('problem') ?? '',
        lead_status_id: params.get('status') ?? '',
    };

    for (const [key, param] of Object.entries(extra)) {
        (filters as Record<string, string>)[key] = params.get(param) ?? '';
    }

    return { params, set, reset, filters };
}
