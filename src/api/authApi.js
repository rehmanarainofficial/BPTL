import { baseApi } from './baseApi';
import Toast from 'react-native-toast-message';

export const authApi = baseApi.injectEndpoints({
  endpoints: builder => ({
    login: builder.mutation({
      query: credentials => {
        const formData = new FormData();
        formData.append('user_id', credentials.username.trim());
        formData.append('password', credentials.password.trim());
        return {
          url: 'users.php',
          method: 'POST',
          body: formData,
        };
      },

      transformResponse: (response, meta, arg) => {
        const isSuccess =
          response.status === true || response.status === 'true';
        if (isSuccess) {
          const dataList = Array.isArray(response.data)
            ? response.data
            : [response.data];
          const user = dataList.find(
            u =>
              String(u?.user_id || '').toLowerCase() ===
              arg.username.trim().toLowerCase(),
          );
          if (user) {
            return { success: true, user, message: response.message };
          } else {
            if (dataList.length === 1) {
              return {
                success: true,
                user: dataList[0],
                message: response.message,
              };
            }
            throw new Error('User not found in response data');
          }
        } else {
          throw new Error(response.message || 'Login failed');
        }
      },
      transformErrorResponse: (response, meta, arg) => {
        return {
          success: false,
          message:
            response?.data?.message ||
            response?.error ||
            'Network error occurred',
          detail: response,
        };
      },
      invalidatesTags: ['Auth', 'User'],
      async onQueryStarted(_arg, { queryFulfilled }) {
        try {
          await queryFulfilled;

          Toast.show({
            type: 'success',
            text1: 'Login Successful',
            text2: 'Welcome back!',
          });
        } catch (error) {
          Toast.show({
            type: 'error',
            text1: 'Login Failed',
            text2:
              error?.error?.message ||
              error?.message ||
              'Please check your credentials and try again.',
          });
        }
      },
    }),
  }),
  overrideExisting: true,
});

export const { useLoginMutation } = authApi;
