import { baseApi } from './baseApi';
import { ApiSuccessResponse, Tag } from '../types';

export const tagsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getTags: builder.query<Tag[], void>({
      query: () => '/api/tags',
      transformResponse: (response: ApiSuccessResponse<Tag[]>) => response?.data ?? [],
      providesTags: ['Tags']
    })
  })
});

export const { useGetTagsQuery } = tagsApi;
