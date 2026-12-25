import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { getFirebase } from '../services/firebase';
import { deleteDeadline, listDeadlines, newDeadlineId, writeDeadline } from '../services/deadlines';
import { errorMessage } from '../services/errors';

export const reserveDeadlineId = () => newDeadlineId(getFirebase().db);

export const fetchDeadlines = createAsyncThunk('deadlines/fetch', async (_, { getState, rejectWithValue }) => {
  try {
    return await listDeadlines(getFirebase().db, getState().session.user.uid);
  } catch (error) {
    return rejectWithValue(errorMessage(error, 'Impossible de charger les échéances.'));
  }
}, { condition: (_, { getState }) => Boolean(getState().session.user) });

export const saveDeadline = createAsyncThunk('deadlines/save', async (args, { getState, dispatch, rejectWithValue }) => {
  const uid = getState().session.user.uid;
  try {
    const db = getFirebase().db;
    if (args.values) await writeDeadline(db, uid, args.id, args.values, args.editing);
    else await deleteDeadline(db, args.id);
    if (getState().session.user?.uid === uid) dispatch(fetchDeadlines());
  } catch (error) {
    return rejectWithValue(error.code === 'tracking/validation'
      ? error.message : errorMessage(error, 'Impossible d’enregistrer la modification.'));
  }
});

const deadlinesSlice = createSlice({
  name: 'deadlines',
  initialState: { items: [], status: 'idle', error: null, requestId: null, enabled: false, reminderError: null },
  reducers: {
    reminderPreference(state, { payload }) { state.enabled = payload; },
    reminderFailure(state, { payload }) { state.reminderError = payload; },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchDeadlines.pending, (state, action) => {
      state.status = 'loading';
      state.error = null;
      state.requestId = action.meta.requestId;
    }).addCase(fetchDeadlines.fulfilled, (state, action) => {
      if (state.requestId !== action.meta.requestId) return;
      state.items = action.payload;
      state.status = 'ready';
      state.requestId = null;
    }).addCase(fetchDeadlines.rejected, (state, action) => {
      if (state.requestId !== action.meta.requestId) return;
      state.status = 'failed';
      state.error = action.payload ?? 'Impossible de charger les échéances.';
      state.requestId = null;
    });
  },
});

export const { reminderPreference, reminderFailure } = deadlinesSlice.actions;
export default deadlinesSlice.reducer;
