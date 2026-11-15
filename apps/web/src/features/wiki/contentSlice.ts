import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { StackOption, WikiConcept, WikiConceptSummary, WikiTopic } from './types';

interface ContentState {
  topic: WikiTopic | null;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
  latestTopicRequestId: string | null;
  concepts: WikiConceptSummary[];
  conceptsStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  conceptsError: string | null;
  concept: WikiConcept | null;
  conceptStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  conceptError: string | null;
  latestConceptRequestId: string | null;
  stacks: StackOption[];
  stacksStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  stacksError: string | null;
}

const initialState: ContentState = {
  topic: null,
  status: 'idle',
  error: null,
  latestTopicRequestId: null,
  concepts: [],
  conceptsStatus: 'idle',
  conceptsError: null,
  concept: null,
  conceptStatus: 'idle',
  conceptError: null,
  latestConceptRequestId: null,
  stacks: [],
  stacksStatus: 'idle',
  stacksError: null,
};

const apiBaseUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:5110';

export const fetchStacks = createAsyncThunk<StackOption[], void, { rejectValue: string }>(
  'content/fetchStacks',
  async (_, { rejectWithValue }) => {
    try {
      const response = await fetch(`${apiBaseUrl}/api/v1/stacks`);
      if (!response.ok) return rejectWithValue('The technology stack catalog could not be loaded.');
      return (await response.json()) as StackOption[];
    } catch {
      return rejectWithValue('Could not reach the wiki API. Start the .NET service and try again.');
    }
  },
);

export const fetchConcepts = createAsyncThunk<WikiConceptSummary[], void, { rejectValue: string }>(
  'content/fetchConcepts',
  async (_, { rejectWithValue }) => {
    try {
      const response = await fetch(`${apiBaseUrl}/api/v1/concepts`);
      if (!response.ok) return rejectWithValue('The concept catalog could not be loaded.');
      return (await response.json()) as WikiConceptSummary[];
    } catch {
      return rejectWithValue('Could not reach the wiki API. Start the .NET service and try again.');
    }
  },
);

export const fetchConcept = createAsyncThunk<WikiConcept, string, { rejectValue: string }>(
  'content/fetchConcept',
  async (id, { rejectWithValue }) => {
    try {
      const response = await fetch(`${apiBaseUrl}/api/v1/concepts/${encodeURIComponent(id)}`);
      if (!response.ok) return rejectWithValue(response.status === 404 ? 'That concept is not available.' : 'The concept could not be loaded.');
      return (await response.json()) as WikiConcept;
    } catch {
      return rejectWithValue('Could not reach the wiki API. Start the .NET service and try again.');
    }
  },
);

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
      .addCase(fetchTopic.pending, (state, action) => {
        state.latestTopicRequestId = action.meta.requestId;
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchTopic.fulfilled, (state, action) => {
        if (state.latestTopicRequestId !== action.meta.requestId) return;
        state.status = 'succeeded';
        state.topic = action.payload;
      })
      .addCase(fetchTopic.rejected, (state, action) => {
        if (state.latestTopicRequestId !== action.meta.requestId) return;
        state.status = 'failed';
        state.error = action.payload ?? 'The learning topic could not be loaded.';
      })
      .addCase(fetchConcepts.pending, (state) => {
        state.conceptsStatus = 'loading';
        state.conceptsError = null;
      })
      .addCase(fetchConcepts.fulfilled, (state, action) => {
        state.conceptsStatus = 'succeeded';
        state.concepts = action.payload;
      })
      .addCase(fetchConcepts.rejected, (state, action) => {
        state.conceptsStatus = 'failed';
        state.conceptsError = action.payload ?? 'The concept catalog could not be loaded.';
      })
      .addCase(fetchConcept.pending, (state, action) => {
        state.latestConceptRequestId = action.meta.requestId;
        state.conceptStatus = 'loading';
        state.conceptError = null;
      })
      .addCase(fetchConcept.fulfilled, (state, action) => {
        if (state.latestConceptRequestId !== action.meta.requestId) return;
        state.conceptStatus = 'succeeded';
        state.concept = action.payload;
      })
      .addCase(fetchConcept.rejected, (state, action) => {
        if (state.latestConceptRequestId !== action.meta.requestId) return;
        state.conceptStatus = 'failed';
        state.conceptError = action.payload ?? 'The concept could not be loaded.';
      })
      .addCase(fetchStacks.pending, (state) => {
        state.stacksStatus = 'loading';
        state.stacksError = null;
      })
      .addCase(fetchStacks.fulfilled, (state, action) => {
        state.stacksStatus = 'succeeded';
        state.stacks = action.payload;
      })
      .addCase(fetchStacks.rejected, (state, action) => {
        state.stacksStatus = 'failed';
        state.stacksError = action.payload ?? 'The technology stack catalog could not be loaded.';
      });
  },
});

export const contentReducer = contentSlice.reducer;
