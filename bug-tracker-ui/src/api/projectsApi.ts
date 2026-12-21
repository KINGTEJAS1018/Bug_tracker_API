import { baseApi } from './baseApi';
import { ApiSuccessResponse, Project, User } from '../types';

interface ProjectMemberArg {
  id: string;
  userId: string;
}

export const projectsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getProjects: builder.query<Project[], void>({
      query: () => '/api/projects',
      transformResponse: (response: ApiSuccessResponse<Project[]>) => response?.data ?? [],
      providesTags: ['Projects']
    }),
    getProject: builder.query<Project | null, string>({
      query: (id) => `/api/projects/${id}`,
      transformResponse: (response: ApiSuccessResponse<Project>) => response?.data ?? null,
      providesTags: (_result, _error, id) => [{ type: 'Project', id }]
    }),
    addProjectMember: builder.mutation<User[], ProjectMemberArg>({
      query: ({ id, userId }) => ({
        url: `/api/projects/${id}/members`,
        method: 'POST',
        body: { userId }
      }),
      transformResponse: (response: ApiSuccessResponse<User[]>) => response?.data ?? [],
      invalidatesTags: (_result, _error, { id }) => [{ type: 'Project', id }, 'Projects']
    }),
    removeProjectMember: builder.mutation<void, ProjectMemberArg>({
      query: ({ id, userId }) => ({
        url: `/api/projects/${id}/members/${userId}`,
        method: 'DELETE'
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'Project', id }, 'Projects']
    })
  })
});

export const {
  useGetProjectsQuery,
  useGetProjectQuery,
  useAddProjectMemberMutation,
  useRemoveProjectMemberMutation
} = projectsApi;
