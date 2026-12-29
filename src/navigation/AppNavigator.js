import { useEffect, useState } from 'react';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useDispatch, useSelector } from 'react-redux';
import { ScrollScreen } from '../components/Screen';
import { ErrorView, LoadingView } from '../components/StateView';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import VehicleDetailScreen from '../screens/VehicleDetailScreen';
import VehicleFormScreen from '../screens/VehicleFormScreen';
import TrackingFormScreen, { trackingTitles } from '../screens/TrackingFormScreen';
import VehicleTrackingScreen from '../screens/VehicleTrackingScreen';
import DeadlineScreen, { DeadlineFormScreen } from '../screens/DeadlineScreen';
import { watchSession } from '../services/auth';
import { errorMessage } from '../services/errors';
import { sessionChanged, sessionFailed, sessionLoading, syncProfile } from '../store/sessionSlice';
import { loadVehicles } from '../store/vehiclesSlice';
import { colors } from '../theme';
import { ExpenseHistoryScreen } from '../screens/StatisticsScreen';
import MainTabs from './MainTabs';

const Stack = createNativeStackNavigator();
const navigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: colors.accent,
    background: colors.background,
    card: colors.surface,
    text: colors.ink,
    border: colors.line,
    notification: colors.danger,
  },
};

export default function AppNavigator() {
  const dispatch = useDispatch();
  const { user, status, error } = useSelector((state) => state.session);
  const [attempt, setAttempt] = useState(0);
  const uid = user?.uid;

  useEffect(() => {
    dispatch(sessionLoading());
    try {
      return watchSession((session) => dispatch(sessionChanged(session)));
    } catch (failure) {
      dispatch(sessionFailed(errorMessage(failure, 'Impossible d’initialiser la session Firebase.')));
    }
  }, [attempt, dispatch]);

  useEffect(() => {
    if (!uid) return;
    dispatch(syncProfile());
    dispatch(loadVehicles());
  }, [dispatch, uid]);

  if (status !== 'ready') {
    return (
      <ScrollScreen top bottom contentStyle={{ justifyContent: 'center' }}>
        {error ? <ErrorView message={error} onRetry={() => setAttempt((count) => count + 1)} />
          : <LoadingView message="Vérification de la session…" />}
      </ScrollScreen>
    );
  }

  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator screenOptions={{
        headerTintColor: colors.ink,
        headerTitleAlign: 'center',
        headerShadowVisible: false,
        headerTitleStyle: { fontWeight: '700' },
        headerBackButtonDisplayMode: 'minimal',
      }}>
        {uid ? (
          <Stack.Group navigationKey={uid}>
            <Stack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
            <Stack.Screen name="ExpenseHistory" component={ExpenseHistoryScreen} options={{ title: "Historique des dépenses" }} />
            <Stack.Screen name="VehicleDetail" component={VehicleDetailScreen} options={{ title: 'Détails du véhicule' }} />
            <Stack.Screen name="VehicleTracking" component={VehicleTrackingScreen} options={{ title: 'Suivi du véhicule' }} />
            <Stack.Screen name="Deadlines" component={DeadlineScreen} options={{ title: 'Échéances' }} />
            <Stack.Screen name="DeadlineForm" component={DeadlineFormScreen}
              options={({ route }) => ({ title: route.params?.deadlineId ? 'Modifier l’échéance' : 'Nouvelle échéance' })} />
            <Stack.Screen name="TrackingForm" component={TrackingFormScreen}
              options={({ route }) => ({ title: trackingTitles[route.params?.mode] ?? 'Suivi du véhicule' })} />
            <Stack.Screen name="VehicleForm" component={VehicleFormScreen} options={({ route }) => ({
              title: route.params?.vehicleId ? 'Modifier le véhicule' : 'Ajouter un véhicule',
            })} />
          </Stack.Group>
        ) : (
          <Stack.Group navigationKey="guest">
            <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Register" component={RegisterScreen} options={{ title: 'Inscription' }} />
          </Stack.Group>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
