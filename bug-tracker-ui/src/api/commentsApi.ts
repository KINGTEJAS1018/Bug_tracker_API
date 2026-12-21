import { baseApi } from './baseApi';
import { ApiSuccessResponse, Comment } from '../types';

interface CreateCommentRequest {
  bugId: string;
  content: string;
}

interface DeleteCommentRequest {
  bugId: string;
  commentId: string;
}

export const commentsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getComments: builder.query<Comment[], string>({
      query: (bugId) => `/api/bugs/${bugId}/comments`,
      transformResponse: (response: ApiSuccessResponse<Comment[]>) => response?.data ?? [],
      providesTags: (_result, _error, bugId) => [{ type: 'Comments', id: bugId }]
    }),
    createComment: builder.mutation<Comment | null, CreateCommentRequest>({
      query: ({ bugId, content }) => ({
        url: `/api/bugs/${bugId}/comments`,
        method: 'POST',
        body: { content }
      }),
      transformResponse: (response: ApiSuccessResponse<Comment>) => response?.data ?? null,
      invalidatesTags: (_result, _error, { bugId }) => [{ type: 'Comments', id: bugId }]
    }),
    deleteComment: builder.mutation<void, DeleteCommentRequest>({
      query: ({ bugId, commentId }) => ({
        url: `/api/bugs/${bugId}/comments/${commentId}`,
        method: 'DELETE'
      }),
      invalidatesTags: (_result, _error, { bugId }) => [{ type: 'Comments', id: bugId }]
    })
  })
});

export const {
  useGetCommentsQuery,
  useCreateCommentMutation,
  useDeleteCommentMutation
} = commentsApi;
