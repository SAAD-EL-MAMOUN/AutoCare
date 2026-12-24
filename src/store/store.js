import { combineReducers, configureStore } from '@reduxjs/toolkit';
import catalog from './catalogSlice';
import session, { sessionChanged } from './sessionSlice';
import vehicles from './vehiclesSlice';

const reducer = combineReducers({ session, catalog, vehicles });

export const store = configureStore({
  reducer(state, action) {
    if (sessionChanged.match(action) && state?.session.user?.uid !== action.payload?.uid) {
      // Les listes et opérations de l’ancien compte ne passent pas au suivant.
      return reducer({ session: state?.session }, action);
    }
    return reducer(state, action);
  },
});
