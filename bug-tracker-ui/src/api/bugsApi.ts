import { baseApi } from './baseApi';
import {
  ApiSuccessResponse,
  Bug,
  BugPriority,
  BugsListResult,
  BugStatus
} from '../types';

export interface GetBugsParams {
  id: string;
  status?: BugStatus | '';
  priority?: BugPriority | '';
  assignee?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface GetBugParams {
  id: string;
  bugId: string;
}

export interface CreateBugRequest {
  id: string;
  title: string;
  description: string;
  priority: BugPriority;
  tags?: string[];
}

export interface UpdateBugRequest {
  id: string;
  bugId: string;
  title?: string;
  description?: string;
  priority?: BugPriority;
  status?: BugStatus;
  assignedTo?: string | null;
  tags?: string[];
}

export const bugsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getBugs: builder.query<BugsListResult, GetBugsParams>({
      query: ({ id, status, priority, assignee, search, page, limit }) => {
        const params: Record<string, string | number> = {};
        if (status) params.status = status;
        if (priority) params.priority = priority;
        if (assignee) params.assignee = assignee;
        if (search) params.search = search;
        if (page) params.page = page;
        if (limit) params.limit = limit;

        return {
          url: `/api/projects/${id}/bugs`,
          params
        };
      },
      transformResponse: (response: ApiSuccessResponse<BugsListResult>) =>
        response?.data ?? { bugs: [], pagination: { total: 0, page: 1, limit: 10, pages: 0 } },
      providesTags: (_result, _error, { id }) => [{ type: 'Bugs', id }]
    }),
    getBug: builder.query<Bug | null, GetBugParams>({
      query: ({ id, bugId }) => `/api/projects/${id}/bugs/${bugId}`,
      transformResponse: (response: ApiSuccessResponse<Bug>) => response?.data ?? null,
      providesTags: (_result, _error, { bugId }) => [{ type: 'Bug', id: bugId }]
    }),
    createBug: builder.mutation<Bug | null, CreateBugRequest>({
      query: ({ id, ...body }) => ({
        url: `/api/projects/${id}/bugs`,
        method: 'POST',
        body
      }),
      transformResponse: (response: ApiSuccessResponse<Bug>) => response?.data ?? null,
      invalidatesTags: (_result, _error, { id }) => [{ type: 'Bugs', id }, 'Projects']
    }),
    updateBug: builder.mutation<Bug | null, UpdateBugRequest>({
      query: ({ id, bugId, ...body }) => ({
        url: `/api/projects/${id}/bugs/${bugId}`,
        method: 'PATCH',
        body
      }),
      transformResponse: (response: ApiSuccessResponse<Bug>) => response?.data ?? null,
      invalidatesTags: (_result, _error, { id, bugId }) => [
        { type: 'Bug', id: bugId },
        { type: 'Bugs', id },
        'Projects'
      ]
    }),
    deleteBug: builder.mutation<void, GetBugParams>({
      query: ({ id, bugId }) => ({
        url: `/api/projects/${id}/bugs/${bugId}`,
        method: 'DELETE'
      }),
      invalidatesTags: (_result, _error, { id, bugId }) => [
        { type: 'Bugs', id },
        { type: 'Bug', id: bugId },
        'Projects'
      ]
    })
  })
});

export const {
  useGetBugsQuery,
  useGetBugQuery,
  useCreateBugMutation,
  useUpdateBugMutation,
  useDeleteBugMutation
} = bugsApi;
