import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { getFirebase } from '../services/firebase';
import { listCarModels } from '../services/catalog';
import { errorMessage } from '../services/errors';

export const loadCatalog = createAsyncThunk('catalog/load', async (_, { rejectWithValue, signal }) => {
  try {
    const { auth, projectId, emulatorHost } = getFirebase();
    return await listCarModels({ projectId, emulatorHost, user: auth.currentUser, signal });
  } catch (error) {
    return rejectWithValue(errorMessage(error, 'Le catalogue n’a pas pu être chargé.'));
  }
}, {
  condition: (_, { getState }) => Boolean(getState().session.user) && getState().catalog.status !== 'loading',
});

const catalogSlice = createSlice({
  name: 'catalog',
  initialState: { items: [], status: 'idle', error: null, requestId: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadCatalog.pending, (state, action) => {
        state.status = 'loading';
        state.error = null;
        state.requestId = action.meta.requestId;
      })
      .addCase(loadCatalog.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.items = action.payload;
        state.status = 'ready';
        state.requestId = null;
      })
      .addCase(loadCatalog.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.status = 'failed';
        state.error = action.payload ?? 'Le catalogue n’a pas pu être chargé.';
        state.requestId = null;
      });
  },
});

export default catalogSlice.reducer;
