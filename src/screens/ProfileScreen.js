import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useDispatch, useSelector } from 'react-redux';
import Button from '../components/Button';
import { layouts, ScrollScreen } from '../components/Screen';
import { ErrorView } from '../components/StateView';
import { endSession } from '../services/auth';
import { errorMessage } from '../services/errors';
import { syncProfile } from '../store/sessionSlice';
import { colors } from '../theme';

export default function ProfileScreen() {
  const dispatch = useDispatch();
  const { user, profileError } = useSelector((state) => state.session);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(null);

  async function logout() {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      await endSession();
    } catch (failure) {
      setError(errorMessage(failure, 'La déconnexion a échoué. Réessayez.'));
    } finally {
      setPending(false);
    }
  }

  return (
    <ScrollScreen top>
      <Text style={layouts.title}>Profil</Text>
      <View style={[layouts.card, styles.identity]}>
        <Ionicons name="person-circle-outline" size={29} color={colors.accent} />
        <View style={styles.account}>
          <Text style={styles.label}>Adresse e-mail</Text>
          <Text selectable style={layouts.body}>{user?.email}</Text>
        </View>
      </View>
      {profileError && <ErrorView message={profileError} onRetry={() => dispatch(syncProfile())} />}
      {error && <ErrorView message={error} />}
      <Button title="Se déconnecter" icon="log-out-outline" variant="secondary" busy={pending} onPress={logout} />
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  identity: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  account: { flex: 1, gap: 2 },
  label: { color: colors.ink, fontWeight: '700', fontSize: 14 },
});
