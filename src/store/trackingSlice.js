import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { getFirebase } from '../services/firebase';
import { errorMessage } from '../services/errors';
import { loadTracking, recordMaintenance, recordMileage, saveTrackingSettings } from '../services/tracking';

const empty = { logs: [], expenses: [], status: 'idle', error: null };
export const vehicleTracking = (state, id) => state.tracking[id] ?? empty;

export const fetchTracking = createAsyncThunk('tracking/fetch', async (id, { getState, rejectWithValue }) => {
  try {
    return await loadTracking(getFirebase().db, getState().session.user.uid, id);
  } catch (error) {
    return rejectWithValue(errorMessage(error, 'Impossible de charger le suivi du véhicule.'));
  }
}, {
  condition: (_, { getState }) => Boolean(getState().session.user),
});

export const saveTracking = createAsyncThunk('tracking/save', async ({ id, mode, values }, { getState, dispatch, rejectWithValue }) => {
  const uid = getState().session.user?.uid;
  try {
    const db = getFirebase().db;
    let patch;
    if (mode === 'mileage') patch = await recordMileage(db, uid, id, values);
    if (mode === 'maintenance') await recordMaintenance(db, uid, id, values);
    if (mode === 'settings') patch = await saveTrackingSettings(db, uid, id, values);
    if (getState().session.user?.uid === uid) dispatch(fetchTracking(id));
    return { patch, id, uid };
  } catch (error) {
    return rejectWithValue(error.code === 'tracking/validation'
      ? error.message : errorMessage(error, 'Impossible de sauvegarder. Réessayez.'));
  }
});

export default createSlice({
  name: 'tracking',
  initialState: {},
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(fetchTracking.pending, (state, action) => {
      const id = action.meta.arg;
      state[id] = { ...(state[id] ?? empty), status: 'loading', error: null, requestId: action.meta.requestId };
    }).addCase(fetchTracking.fulfilled, (state, action) => {
      const id = action.meta.arg;
      if (state[id]?.requestId === action.meta.requestId) {
        state[id] = { ...action.payload, status: 'ready', error: null };
      }
    }).addCase(fetchTracking.rejected, (state, action) => {
      const entry = state[action.meta.arg];
      if (entry?.requestId === action.meta.requestId) {
        entry.status = 'failed';
        entry.error = action.payload ?? 'Impossible de charger le suivi du véhicule.';
        delete entry.requestId;
      }
    });
  },
}).reducer;
