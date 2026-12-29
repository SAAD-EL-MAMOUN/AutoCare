import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';
import { ScrollScreen } from './src/components/Screen';
import { ErrorView } from './src/components/StateView';
import ReminderSync from './src/components/ReminderSync';
import AppNavigator from './src/navigation/AppNavigator';
import { firebaseConfigured } from './src/services/firebase';
import { store } from './src/store/store';

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {firebaseConfigured ? (
        <Provider store={store}>
          <ReminderSync />
          <AppNavigator />
        </Provider>
      ) : (
        <ScrollScreen top bottom contentStyle={{ justifyContent: 'center' }}>
          <ErrorView message="Renseignez la configuration Firebase dans le fichier .env, puis relancez Expo." />
        </ScrollScreen>
      )}
    </SafeAreaProvider>
  );
}
