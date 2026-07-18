import { baseApi } from './baseApi';

export const ticketApi = baseApi.injectEndpoints({
  endpoints: builder => ({
    getTickets: builder.query({
      query: ({ user_id, role_id } = {}) => {
        const formData = new FormData();

        if (user_id !== undefined && user_id !== null) {
          formData.append('user_id', String(user_id).trim());
        }

        if (role_id !== undefined && role_id !== null) {
          formData.append('role_id', String(role_id).trim());
        }

        return {
          url: 'ticket/get_data.php',
          method: 'POST',
          body: formData,
        };
      },
      transformResponse: response => ({
        ...response,
        data: Array.isArray(response?.data)
          ? response.data
          : Array.isArray(response)
          ? response
          : [],
      }),
      providesTags: ['Tickets'],
    }),
  }),
  overrideExisting: true,
});

export const { useGetTicketsQuery } = ticketApi;
export default ticketApi;
