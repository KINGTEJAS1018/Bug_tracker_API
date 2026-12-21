import { baseApi } from './baseApi';
import { ApiSuccessResponse, Profile } from '../types';

export interface UpdateProfileRequest {
  bio?: string;
  avatar?: string;
  github?: string;
}

export const profileApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getProfile: builder.query<Profile | null, void>({
      query: () => '/api/profile',
      transformResponse: (response: ApiSuccessResponse<Profile>) => response?.data ?? null,
      providesTags: ['Profile']
    }),
    updateProfile: builder.mutation<Profile | null, UpdateProfileRequest>({
      query: (body) => ({
        url: '/api/profile',
        method: 'PATCH',
        body
      }),
      transformResponse: (response: ApiSuccessResponse<Profile>) => response?.data ?? null,
      invalidatesTags: ['Profile']
    })
  })
});

export const { useGetProfileQuery, useUpdateProfileMutation } = profileApi;
