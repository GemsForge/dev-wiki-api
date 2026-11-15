import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { WikiTopic } from './types';

interface ContentState {
  topic: WikiTopic | null;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

const initialState: ContentState = {
  topic: null,
  status: 'idle',
  error: null,
};

const apiBaseUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:5110';

export const fetchTopic = createAsyncThunk<WikiTopic, string, { rejectValue: string }>(
  'content/fetchTopic',
  async (slug, { rejectWithValue }) => {
    try {
      const response = await fetch(`${apiBaseUrl}/api/v1/topics/${encodeURIComponent(slug)}`);
      if (!response.ok) {
        return rejectWithValue(response.status === 404 ? 'That learning topic is not available yet.' : 'The learning service could not load this topic.');
      }
      return (await response.json()) as WikiTopic;
    } catch {
      return rejectWithValue('Could not reach the learning API. Start the .NET service and try again.');
    }
  },
);

const contentSlice = createSlice({
  name: 'content',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchTopic.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchTopic.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.topic = action.payload;
      })
      .addCase(fetchTopic.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? 'The learning topic could not be loaded.';
      });
  },
});

export const contentReducer = contentSlice.reducer;
