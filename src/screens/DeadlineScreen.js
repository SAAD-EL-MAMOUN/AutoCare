import { useRef, useState } from 'react';
import { Alert, FlatList, Text, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import Button from '../components/Button';
import ChoiceGroup from '../components/ChoiceGroup';
import Field from '../components/Field';
import { layouts, Screen, ScrollScreen } from '../components/Screen';
import { EmptyView, ErrorView, LoadingView } from '../components/StateView';
import { fetchDeadlines, reserveDeadlineId, saveDeadline } from '../store/deadlinesSlice';
import { colors } from '../theme';
import { deadlineLabels, deadlineStatus } from '../utils/deadlines';
import { formatDate, parseDate, todayDate } from '../utils/maintenance';

export function DeadlineRow({ item }) {
  const status = deadlineStatus(item.date, parseDate(todayDate()));
  const tint = status.days < 0 ? colors.danger : status.days <= item.leadDays ? colors.warning : colors.success;
  return <View style={layouts.card}>
    <Text style={{ color: colors.ink, fontSize: 16, fontWeight: '700' }}>{item.label}</Text>
    <Text style={layouts.body}>{formatDate(item.date)} · <Text style={{ color: tint }}>{status.label}</Text></Text>
  </View>;
}

export default function DeadlineScreen({ navigation, route }) {
  const vehicleId = route.params?.vehicleId;
  const dispatch = useDispatch();
  const vehicle = useSelector((state) => state.vehicles.items.find((item) => item.id === vehicleId));
  const { items, status, error } = useSelector((state) => state.deadlines);
  if (!vehicle) return <Screen bottom><EmptyView title="Véhicule introuvable" /></Screen>;
  const open = (deadlineId) => navigation.navigate('DeadlineForm', { vehicleId, deadlineId });
  return <Screen bottom>
    <FlatList data={items.filter((item) => item.vehicleId === vehicleId)} keyExtractor={(item) => item.id}
      contentContainerStyle={layouts.list}
      ListHeaderComponent={<View style={layouts.stack}>
        <Text style={layouts.title}>{vehicle.modelLabel}</Text>
        <Text style={layouts.body}>{vehicle.licensePlate}</Text>
        <Button title="Ajouter une échéance" icon="add" onPress={() => open()} />
        {error && <ErrorView message={error} onRetry={() => dispatch(fetchDeadlines())} />}
      </View>}
      ListEmptyComponent={status === 'ready' ? <EmptyView title="Aucune échéance enregistrée" />
        : status === 'loading' ? <LoadingView message="Chargement des échéances…" /> : null}
      renderItem={({ item }) => <View style={{ gap: 4 }}>
        <DeadlineRow item={item} />
        <Button title="Modifier" variant="secondary" onPress={() => open(item.id)} />
      </View>}
    />
  </Screen>;
}

export function DeadlineFormScreen({ navigation, route }) {
  const { vehicleId, deadlineId } = route.params ?? {};
  const dispatch = useDispatch();
  const existing = useSelector((state) => state.deadlines.items.find((item) => item.id === deadlineId));
  const vehicle = useSelector((state) => state.vehicles.items.find((item) => item.id === vehicleId));
  const reservedId = useRef(null);
  const [kind, setKind] = useState(existing?.kind ?? 'insurance');
  const [label, setLabel] = useState(existing?.label ?? '');
  const [date, setDate] = useState(existing ? new Date(existing.date).toISOString().slice(0, 10) : '');
  const [leadDays, setLeadDays] = useState(String(existing?.leadDays ?? 7));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(null);

  async function submit(deleting = false) {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      let args = { id: deadlineId };
      if (!deleting) {
        const day = parseDate(date.trim());
        const name = kind === 'custom' ? label.trim() : deadlineLabels[kind];
        const lead = Number(leadDays);
        if (day == null || date.trim() < '1886-01-01') throw new Error('Saisissez une date valide au format AAAA-MM-JJ.');
        if (name.length < 2 || name.length > 80) throw new Error('Saisissez un titre de 2 à 80 caractères.');
        if (!/^\d+$/.test(leadDays.trim()) || lead < 1 || lead > 365) throw new Error('Choisissez un délai de rappel de 1 à 365 jours.');
        if (!deadlineId) reservedId.current ??= reserveDeadlineId();
        args = { id: deadlineId ?? reservedId.current, editing: Boolean(deadlineId),
          values: { kind, label: name, date: day, vehicleId, leadDays: lead } };
      }
      await dispatch(saveDeadline(args)).unwrap();
      navigation.goBack();
    } catch (failure) {
      setError(typeof failure === 'string' ? failure : failure.message);
    } finally {
      setPending(false);
    }
  }

  if (!vehicle || (deadlineId && !existing)) return <ScrollScreen bottom><EmptyView title="Échéance indisponible" /></ScrollScreen>;
  return <ScrollScreen bottom>
    <Text style={layouts.section}>{vehicle.modelLabel} · {vehicle.licensePlate}</Text>
    <ChoiceGroup label="Type d’échéance" options={deadlineLabels} value={kind} onChange={setKind} disabled={pending} />
    {kind === 'custom' && <Field label="Titre" value={label} onChangeText={setLabel} editable={!pending} maxLength={80} />}
    <Field label="Date d’expiration (AAAA-MM-JJ)" value={date} onChangeText={setDate} editable={!pending} maxLength={10} />
    <Field label="Rappeler combien de jours avant ?" value={leadDays} onChangeText={setLeadDays}
      keyboardType="number-pad" editable={!pending} maxLength={3} />
    {error && <ErrorView message={error} />}
    <Button title="Enregistrer" busy={pending} onPress={() => submit()} />
    {existing && <Button title="Supprimer l’échéance" variant="danger" disabled={pending} onPress={() =>
      Alert.alert('Supprimer cette échéance ?', 'Son rappel sera retiré de cet appareil.', [
        { text: 'Annuler', style: 'cancel' }, { text: 'Supprimer', style: 'destructive', onPress: () => submit(true) },
      ])} />}
  </ScrollScreen>;
}
