import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { apiBaseUrl } from '../wiki/contentSlice';
import type { ProjectMapSummary, Technology } from './types';

export interface StackGraph {
  technologies: Technology[];
  map: ProjectMapSummary;
}

interface StackGraphState {
  graph: StackGraph | null;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

const initialState: StackGraphState = { graph: null, status: 'idle', error: null };

/** The web API map is the only project map so far, so every project type is completed against it. */
export const completionProjectType = 'web-api';

export const fetchStackGraph = createAsyncThunk<StackGraph, void, { rejectValue: string }>(
  'stackGraph/fetch',
  async (_, { rejectWithValue }) => {
    try {
      const [technologiesResponse, mapResponse] = await Promise.all([
        fetch(`${apiBaseUrl}/v1/technologies`),
        fetch(`${apiBaseUrl}/v1/maps/${completionProjectType}`),
      ]);
      if (!technologiesResponse.ok || !mapResponse.ok) return rejectWithValue('Stack suggestions are unavailable right now.');
      const technologies = (await technologiesResponse.json()) as Technology[];
      const map = (await mapResponse.json()) as ProjectMapSummary;
      if (!Array.isArray(technologies) || !Array.isArray(map?.parts)) return rejectWithValue('Stack suggestions are unavailable right now.');
      return { technologies, map };
    } catch {
      return rejectWithValue('Stack suggestions are unavailable right now.');
    }
  },
);

const stackGraphSlice = createSlice({
  name: 'stackGraph',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchStackGraph.pending, (state) => { state.status = 'loading'; state.error = null; })
      .addCase(fetchStackGraph.fulfilled, (state, action) => { state.status = 'succeeded'; state.graph = action.payload; })
      .addCase(fetchStackGraph.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? 'Stack suggestions are unavailable right now.';
      });
  },
});

export const stackGraphReducer = stackGraphSlice.reducer;
