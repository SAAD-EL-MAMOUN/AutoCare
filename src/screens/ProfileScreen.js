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
import { reminderFailure, reminderPreference } from '../store/deadlinesSlice';
import { setRemindersEnabled } from '../services/reminders';
import { colors } from '../theme';

export default function ProfileScreen() {
  const dispatch = useDispatch();
  const { user, profileError } = useSelector((state) => state.session);
  const { enabled, reminderError } = useSelector((state) => state.deadlines);
  const [pending, setPending] = useState(false);
  const [reminderPending, setReminderPending] = useState(false);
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

  async function toggleReminders() {
    if (!user || reminderPending) return;
    setReminderPending(true);
    await dispatch(async (send, getState) => {
      try {
        const saved = await setRemindersEnabled(user.uid, !enabled);
        if (getState().session.user?.uid !== user.uid) return;
        if (saved) send(reminderPreference(!enabled));
        send(reminderFailure(saved ? null : 'Autorisez les notifications dans les réglages du téléphone.'));
      } catch {
        if (getState().session.user?.uid === user.uid) send(reminderFailure('Impossible de modifier les rappels.'));
      }
    });
    setReminderPending(false);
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
      <View style={[layouts.card, layouts.stack]}>
        <View style={layouts.row}>
          <Text style={styles.label}>Rappels sur cet appareil</Text>
          <Text style={{ color: enabled ? colors.success : colors.muted }}>{enabled ? 'Activés' : 'Désactivés'}</Text>
        </View>
        <Text style={layouts.body}>Relevé hebdomadaire le dimanche à 18 h et rappels des échéances de vos véhicules.</Text>
        {reminderError && <ErrorView message={reminderError} />}
        <Button title={enabled ? 'Désactiver les rappels' : 'Activer les rappels'} icon="notifications-outline"
          variant="secondary" busy={reminderPending} disabled={pending} onPress={toggleReminders} />
      </View>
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
