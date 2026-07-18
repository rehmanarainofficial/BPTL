import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { API_BASE_URL } from '@env';

const normalizeBaseUrl = url => {
  const baseUrl = (url || '').trim();
  return baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
};

const parseResponse = async response => {
  const text = await response.text();

  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text);
  } catch (_error) {
    return {
      status: false,
      message: response.ok
        ? 'Server returned an invalid response.'
        : `API request failed (${response.status}). Please check the API URL.`,
      raw: text,
    };
  }
};

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({
    baseUrl: normalizeBaseUrl(API_BASE_URL),
    responseHandler: parseResponse,
  }),
  tagTypes: ['Auth', 'User', 'Tickets'],
  keepUnusedDataFor: 600,
  endpoints: () => ({}),
});
