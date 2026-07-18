import { baseApi } from './baseApi';

export const ticketApi = baseApi.injectEndpoints({
  endpoints: builder => ({
    getTickets: builder.query({
      query: () => 'ticket/get_data.php',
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
