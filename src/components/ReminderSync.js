import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { fetchDeadlines, reminderFailure, reminderPreference } from '../store/deadlinesSlice';
import { remindersEnabled, removeOtherAccountsReminders, syncReminders } from '../services/reminders';

export default function ReminderSync() {
  const dispatch = useDispatch();
  const { user, status: sessionStatus } = useSelector((state) => state.session);
  const { items: vehicles, hasLoaded } = useSelector((state) => state.vehicles);
  const { enabled, items, status } = useSelector((state) => state.deadlines);
  const uid = user?.uid;
  const [loadedUid, setLoadedUid] = useState(null);

  useEffect(() => {
    if (sessionStatus !== 'ready') return;
    let active = true;
    removeOtherAccountsReminders(uid).catch(() => {
      if (active) dispatch(reminderFailure('Impossible de retirer les rappels de l’ancien compte.'));
    });
    return () => { active = false; };
  }, [dispatch, sessionStatus, uid]);

  useEffect(() => {
    if (!uid) {
      setLoadedUid(null);
      return;
    }
    let active = true;
    dispatch(fetchDeadlines());
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') dispatch(fetchDeadlines());
    });
    remindersEnabled(uid).then((value) => {
      if (active) dispatch(reminderPreference(value));
    }).catch(() => {
      if (active) dispatch(reminderFailure('Impossible de lire la préférence de rappel.'));
    }).finally(() => {
      if (active) setLoadedUid(uid);
    });
    return () => { active = false; subscription.remove(); };
  }, [dispatch, uid]);

  useEffect(() => {
    if (sessionStatus !== 'ready' || !uid || loadedUid !== uid) return;
    if (enabled && (!hasLoaded || status !== 'ready')) return;
    let active = true;
    syncReminders(enabled ? uid : null, vehicles, items).then(() => {
      if (active) dispatch(reminderFailure(null));
    }).catch(() => {
      if (active) dispatch(reminderFailure('Impossible de synchroniser les rappels sur cet appareil.'));
    });
    return () => { active = false; };
  }, [dispatch, enabled, hasLoaded, items, loadedUid, sessionStatus, status, uid, vehicles]);

  return null;
}
