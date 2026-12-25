import { combineReducers, configureStore } from '@reduxjs/toolkit';
import catalog from './catalogSlice';
import session, { sessionChanged } from './sessionSlice';
import vehicles from './vehiclesSlice';
import tracking, { saveTracking } from './trackingSlice';
import deadlines from './deadlinesSlice';

const reducer = combineReducers({ session, catalog, vehicles, tracking, deadlines });

export const store = configureStore({
  reducer(state, action) {
    if (saveTracking.fulfilled.match(action) && state?.session.user?.uid !== action.payload.uid) return state;
    if (sessionChanged.match(action) && state?.session.user?.uid !== action.payload?.uid) {
      // Les listes et opérations de l’ancien compte ne passent pas au suivant.
      return reducer({ session: state?.session }, action);
    }
    return reducer(state, action);
  },
});
