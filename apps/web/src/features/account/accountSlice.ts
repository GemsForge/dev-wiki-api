import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { getSession } from './accountApi';

interface AccountState {
  /** `unavailable` means the API is offline or too old for accounts; everything else still works as a guest. */
  status: 'loading' | 'guest' | 'signedIn' | 'unavailable';
  email: string | null;
}

const initialState: AccountState = { status: 'loading', email: null };

/** Asks the API who is signed in (#56). The session itself is in a cookie that scripts can't read. */
export const fetchSession = createAsyncThunk('account/fetchSession', async () => {
  const { signedIn, email } = await getSession();
  return { signedIn, email };
});

const accountSlice = createSlice({
  name: 'account',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchSession.fulfilled, (state, { payload }) => {
        state.status = payload.signedIn ? 'signedIn' : 'guest';
        state.email = payload.signedIn ? payload.email : null;
      })
      .addCase(fetchSession.rejected, (state) => {
        state.status = 'unavailable';
        state.email = null;
      });
  },
});

export const accountReducer = accountSlice.reducer;
