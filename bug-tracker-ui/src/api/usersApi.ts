import { baseApi } from './baseApi';
import { ApiSuccessResponse, User } from '../types';

export const usersApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getUsers: builder.query<User[], void>({
      query: () => '/api/users',
      transformResponse: (response: ApiSuccessResponse<User[]>) => response?.data ?? [],
      providesTags: ['Users']
    })
  })
});

export const { useGetUsersQuery } = usersApi;
