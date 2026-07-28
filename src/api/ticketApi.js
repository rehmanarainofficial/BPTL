import { baseApi } from './baseApi';

export const ticketApi = baseApi.injectEndpoints({
  endpoints: builder => ({
    getTickets: builder.query({
      query: ({ user_id, role_id, ticket_view_status } = {}) => {
        const formData = new FormData();

        if (user_id !== undefined && user_id !== null) {
          formData.append('user_id', String(user_id).trim());
        }

        if (role_id !== undefined && role_id !== null) {
          formData.append('role_id', String(role_id).trim());
        }

        if (ticket_view_status !== undefined && ticket_view_status !== null) {
          formData.append(
            'ticket_view_status',
            String(ticket_view_status).trim(),
          );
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
    pickupTicket: builder.mutation({
      query: ({ id, user_id }) => {
        const formData = new FormData();

        if (id !== undefined && id !== null) {
          formData.append('id', String(id).trim());
        }

        if (user_id !== undefined && user_id !== null) {
          formData.append('user_id', String(user_id).trim());
        }

        return {
          url: 'ticket/pickup_ticket_post.php',
          method: 'POST',
          body: formData,
        };
      },
      invalidatesTags: ['Tickets'],
    }),
    updateTicketStatus: builder.mutation({
      query: ({ id, user_id, lineman_status, lineman_comments }) => {
        const formData = new FormData();

        if (id !== undefined && id !== null) {
          formData.append('id', String(id).trim());
        }

        if (user_id !== undefined && user_id !== null) {
          formData.append('user_id', String(user_id).trim());
        }

        if (lineman_status !== undefined && lineman_status !== null) {
          formData.append('lineman_status', String(lineman_status).trim());
        }

        if (lineman_comments !== undefined && lineman_comments !== null) {
          formData.append('lineman_comments', String(lineman_comments).trim());
        }

        return {
          url: 'ticket/pickup_ticket_status_post.php',
          method: 'POST',
          body: formData,
        };
      },
      invalidatesTags: ['Tickets'],
    }),
  }),
  overrideExisting: true,
});

export const useGetTicketsQuery =
  ticketApi.useGetTicketsQuery || ticketApi.endpoints.getTickets.useQuery;

export const usePickupTicketMutation =
  ticketApi.usePickupTicketMutation ||
  ticketApi.endpoints.pickupTicket.useMutation;

export const useUpdateTicketStatusMutation =
  ticketApi.useUpdateTicketStatusMutation ||
  ticketApi.endpoints.updateTicketStatus.useMutation;

export default ticketApi;
