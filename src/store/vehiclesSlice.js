import { createAsyncThunk, createSlice, isAnyOf } from '@reduxjs/toolkit';
import { getFirebase } from '../services/firebase';
import { createVehicle, deleteVehicle, listVehicles, newVehicleId, updateVehicle } from '../services/vehicles';
import { readSelectedVehicle, writeSelectedVehicle } from '../services/preferences';
import { errorMessage } from '../services/errors';
import { compareVehicles } from '../utils/format';
import { saveTracking } from './trackingSlice';

function canRequest(_, { getState }) {
  const { session, vehicles } = getState();
  return Boolean(session.user) && vehicles.loadStatus !== 'loading' && !vehicles.mutationId;
}

export const loadVehicles = createAsyncThunk('vehicles/load', async (_, { getState, rejectWithValue }) => {
  const { session, vehicles } = getState();
  const uid = session.user.uid;
  try {
    const [items, storedId] = await Promise.all([
      listVehicles(getFirebase().db, uid),
      vehicles.hasLoaded ? null : readSelectedVehicle(uid),
    ]);
    return { items, storedId };
  } catch (error) {
    return rejectWithValue(errorMessage(error, 'Le garage n’a pas pu être chargé.'));
  }
}, { condition: canRequest });

export const saveVehicle = createAsyncThunk('vehicles/save', async (input, { getState, rejectWithValue }) => {
  try {
    const { db } = getFirebase();
    return input.editing
      ? await updateVehicle(db, input.id, input.vehicle)
      : await createVehicle(db, getState().session.user.uid, input.id, input.vehicle);
  } catch (error) {
    return rejectWithValue(errorMessage(error, 'Le véhicule n’a pas pu être enregistré.'));
  }
}, { condition: canRequest });

export const removeVehicle = createAsyncThunk('vehicles/remove', async (id, { rejectWithValue }) => {
  try {
    return await deleteVehicle(getFirebase().db, id);
  } catch (error) {
    return rejectWithValue(errorMessage(error, 'Le véhicule n’a pas pu être supprimé.'));
  }
}, { condition: canRequest });

export function reserveVehicleId() {
  return newVehicleId(getFirebase().db);
}

export function selectVehicle(id) {
  return (dispatch, getState) => {
    const { session, vehicles } = getState();
    if (!session.user || !vehicles.items.some((vehicle) => vehicle.id === id)) return;
    dispatch(selectionUpdated(id));
    return writeSelectedVehicle(session.user.uid, id);
  };
}

export function activeVehicle(state) {
  const { items, selectedId } = state.vehicles;
  return items.find((vehicle) => vehicle.id === selectedId) ?? items[0] ?? null;
}

const vehiclesSlice = createSlice({
  name: 'vehicles',
  initialState: {
    items: [],
    selectedId: null,
    hasLoaded: false,
    loadStatus: 'idle',
    loadError: null,
    loadId: null,
    mutationId: null,
  },
  reducers: {
    selectionUpdated(state, { payload }) {
      state.selectedId = payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadVehicles.pending, (state, action) => {
        state.loadStatus = 'loading';
        state.loadError = null;
        state.loadId = action.meta.requestId;
      })
      .addCase(loadVehicles.fulfilled, (state, action) => {
        if (state.loadId !== action.meta.requestId) return;
        state.items = action.payload.items;
        const selectedId = state.selectedId ?? action.payload.storedId;
        state.selectedId = state.items.some((vehicle) => vehicle.id === selectedId) ? selectedId : null;
        state.hasLoaded = true;
        state.loadStatus = 'ready';
        state.loadId = null;
      })
      .addCase(loadVehicles.rejected, (state, action) => {
        if (state.loadId !== action.meta.requestId) return;
        state.loadStatus = 'failed';
        state.loadError = action.payload ?? 'Le garage n’a pas pu être chargé.';
        state.loadId = null;
      })
      .addCase(saveVehicle.fulfilled, (state, action) => {
        if (state.mutationId !== action.meta.requestId) return;
        const previous = state.items.find((item) => item.id === action.payload.id);
        const vehicle = { ...previous, ...action.payload };
        state.items = [...state.items.filter((item) => item.id !== vehicle.id), vehicle].sort(compareVehicles);
        state.mutationId = null;
      })
      .addCase(removeVehicle.fulfilled, (state, action) => {
        if (state.mutationId !== action.meta.requestId) return;
        state.items = state.items.filter((vehicle) => vehicle.id !== action.payload);
        if (state.selectedId === action.payload) state.selectedId = null;
        state.mutationId = null;
      })
      .addCase(saveTracking.fulfilled, (state, action) => {
        const vehicle = state.items.find((item) => item.id === action.payload.id);
        if (vehicle && action.payload.patch) Object.assign(vehicle, action.payload.patch);
      })
      .addMatcher(isAnyOf(saveVehicle.pending, removeVehicle.pending), (state, action) => {
        state.mutationId = action.meta.requestId;
      })
      .addMatcher(isAnyOf(saveVehicle.rejected, removeVehicle.rejected), (state, action) => {
        if (state.mutationId === action.meta.requestId) state.mutationId = null;
      });
  },
});

const { selectionUpdated } = vehiclesSlice.actions;
export default vehiclesSlice.reducer;
