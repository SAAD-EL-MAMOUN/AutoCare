import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { getFirebase } from '../services/firebase';
import { ensureProfile } from '../services/profile';
import { errorMessage } from '../services/errors';

export const syncProfile = createAsyncThunk('session/syncProfile', async (_, { getState, rejectWithValue }) => {
  try {
    await ensureProfile(getFirebase().db, getState().session.user);
  } catch (error) {
    return rejectWithValue(errorMessage(error, 'Le profil n’a pas pu être enregistré.'));
  }
}, {
  condition: (_, { getState }) => Boolean(getState().session.user)
    && getState().session.profileStatus !== 'loading',
});

const initialState = {
  status: 'loading',
  user: null,
  error: null,
  profileStatus: 'idle',
  profileError: null,
  profileRequestId: null,
};

const sessionSlice = createSlice({
  name: 'session',
  initialState,
  reducers: {
    sessionChanged(state, { payload }) {
      if (state.user?.uid !== payload?.uid) {
        return { ...initialState, status: 'ready', user: payload };
      }
      state.status = 'ready';
      state.error = null;
      state.user = payload;
    },
    sessionFailed(state, { payload }) {
      state.status = 'failed';
      state.error = payload;
    },
    sessionLoading(state) {
      state.status = 'loading';
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(syncProfile.pending, (state, action) => {
        state.profileStatus = 'loading';
        state.profileError = null;
        state.profileRequestId = action.meta.requestId;
      })
      .addCase(syncProfile.fulfilled, (state, action) => {
        if (state.profileRequestId !== action.meta.requestId) return;
        state.profileStatus = 'ready';
        state.profileRequestId = null;
      })
      .addCase(syncProfile.rejected, (state, action) => {
        if (state.profileRequestId !== action.meta.requestId) return;
        state.profileStatus = 'failed';
        state.profileError = action.payload ?? 'Le profil n’a pas pu être enregistré.';
        state.profileRequestId = null;
      });
  },
});

export const { sessionChanged, sessionFailed, sessionLoading } = sessionSlice.actions;
export default sessionSlice.reducer;
