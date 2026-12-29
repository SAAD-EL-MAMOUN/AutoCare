import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import Button from '../components/Button';
import VehiclePicker from '../components/VehiclePicker';
import { layouts, Screen, ScrollScreen } from '../components/Screen';
import { EmptyView, ErrorView, LoadingView } from '../components/StateView';
import { allExpensesKey, fetchTracking, vehicleTracking } from '../store/trackingSlice';
import { colors } from '../theme';
import { expenseLabels, filterExpenses, money, monthlyExpenses } from '../utils/expenses';
import { formatDate, operationLabels } from '../utils/maintenance';

const chartColors = { fuel: colors.fuel, maintenance: colors.accent };

function ExpenseChart({ months, onSelect }) {
  const max = Math.max(1, ...months.map((month) => month.fuel + month.maintenance));
  return (
    <View style={[layouts.card, { gap: 6 }]}>
      <Text style={layouts.section}>Six derniers mois</Text>
      <Text style={layouts.body}>Touchez un mois pour voir ses dépenses.</Text>
      {[...months].reverse().map((month) => (
        <Pressable key={month.key} onPress={() => onSelect(month.key)}
          accessibilityRole="button" style={({ pressed }) => [styles.month, pressed && { backgroundColor: colors.raised }]}>
          <View style={{ flex: 1, gap: 5 }}>
            <View style={layouts.row}>
              <Text style={styles.label}>{month.label}</Text>
              <Text style={styles.label}>{money.format(month.fuel + month.maintenance)} DH</Text>
            </View>
            <View style={styles.track}>
              {Object.keys(chartColors).map((type) => <View key={type} style={{
                width: `${month[type] / max * 100}%`, backgroundColor: chartColors[type],
              }} />)}
            </View>
          </View>
          <Ionicons name="chevron-forward" size={15} color={colors.muted} />
        </Pressable>
      ))}
    </View>
  );
}

export default function StatisticsScreen({ navigation }) {
  const dispatch = useDispatch();
  const { expenses, error, status } = useSelector((state) => vehicleTracking(state, allExpensesKey));
  const vehicles = useSelector((state) => state.vehicles.items);
  const [selection, setSelection] = useState(null);
  const vehicleId = vehicles.some((vehicle) => vehicle.id === selection) ? selection : null;
  const refresh = useCallback(() => dispatch(fetchTracking(allExpensesKey)), [dispatch]);
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));
  const months = monthlyExpenses(filterExpenses(expenses, { vehicleId }));
  const current = months.at(-1);
  const open = (month) => navigation.navigate('ExpenseHistory', { vehicleId, month });

  return (
    <ScrollScreen top>
      <Text style={layouts.title}>Statistiques</Text>
      <VehiclePicker vehicles={vehicles} selectedId={vehicleId} onSelect={setSelection} allowAll />
      {error && <ErrorView message={error} onRetry={refresh} />}
      {status !== 'ready' && !error && <LoadingView message="Chargement des dépenses…" />}
      {status === 'ready' && <>
        <View style={[layouts.card, layouts.stack]}>
          <Text style={layouts.section}>Ce mois-ci</Text>
          <Text style={layouts.title}>{money.format(current.fuel + current.maintenance)} DH</Text>
          {Object.entries(expenseLabels).map(([type, label]) => (
            <View key={type} style={layouts.row}>
              <Text style={layouts.body}><Ionicons name="ellipse" color={chartColors[type]} size={12} />  {label}</Text>
              <Text style={styles.value}>{money.format(current[type])} DH</Text>
            </View>
          ))}
        </View>
        <ExpenseChart months={months} onSelect={open} />
        <Button title="Historique complet" icon="receipt-outline" onPress={() => open(null)} />
        {!vehicleId && <Text style={layouts.body}>Les totaux incluent aussi les véhicules retirés du garage.</Text>}
      </>}
    </ScrollScreen>
  );
}

export function ExpenseHistoryScreen({ route }) {
  const dispatch = useDispatch();
  const vehicles = useSelector((state) => state.vehicles.items);
  const [vehicleId, setVehicleId] = useState(route.params.vehicleId);
  const [month, setMonth] = useState(route.params.month);
  const [type, setType] = useState(null);
  const key = vehicleId ?? allExpensesKey;
  const { expenses, status, error } = useSelector((state) => vehicleTracking(state, key));
  const refresh = useCallback(() => dispatch(fetchTracking(key)), [dispatch, key]);
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));
  const filtered = filterExpenses(expenses, { vehicleId, type, month });
  const total = filtered.reduce((sum, item) => sum + Math.round(item.cost * 100), 0) / 100;
  const names = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle.modelLabel + ' · ' + vehicle.licensePlate]));
  const period = month ? new Date(month + '-01T00:00:00Z').toLocaleDateString('fr-MA',
    { month: 'long', year: 'numeric', timeZone: 'UTC' }) : 'Toutes les périodes';

  return (
    <Screen bottom>
      <FlatList data={filtered} keyExtractor={(item) => item.id} contentContainerStyle={layouts.list}
        refreshControl={<RefreshControl refreshing={status === 'loading' && expenses.length > 0} onRefresh={refresh} />}
        ListHeaderComponent={<View style={layouts.stack}>
          <VehiclePicker vehicles={vehicles} selectedId={vehicleId} onSelect={setVehicleId} allowAll />
          <View style={styles.filters}>
            {[[null, 'Tout'], ...Object.entries(expenseLabels)].map(([id, label]) => (
              <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected: id === type }}
                onPress={() => setType(id)} style={[styles.filter, id === type && styles.selected]}>
                <Text style={[styles.label, id === type && { color: colors.onAccent }]}>{label}</Text>
              </Pressable>
            ))}
          </View>
          <View style={layouts.row}>
            <Text style={layouts.body}>{period}</Text>
            {status === 'ready' && <Text style={layouts.section}>{money.format(total)} DH</Text>}
          </View>
          {month && <Button title="Afficher toutes les périodes" variant="secondary" onPress={() => setMonth(null)} />}
          {error && <ErrorView message={error} onRetry={refresh} />}
          {status === 'loading' && !expenses.length && <LoadingView message="Chargement des dépenses…" />}
        </View>}
        ListEmptyComponent={status === 'ready' ? <EmptyView title="Aucune dépense pour ces filtres" /> : null}
        renderItem={({ item }) => <View style={layouts.card}>
          <View style={layouts.row}>
            <Text style={styles.value}>{item.operation ? operationLabels[item.operation] : expenseLabels[item.type]}</Text>
            <Text style={styles.value}>{money.format(item.cost)} DH</Text>
          </View>
          <Text style={layouts.body}>{formatDate(item.date)} · {names.get(item.vehicleId) ?? 'Véhicule archivé'}</Text>
        </View>}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  value: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  month: { minHeight: 44, paddingHorizontal: 4, borderRadius: 8, flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  track: { height: 7, flexDirection: 'row', overflow: 'hidden', backgroundColor: colors.line, borderRadius: 5 },
  label: { color: colors.ink, fontSize: 13, fontWeight: '600' },
  selected: { backgroundColor: colors.accent, borderColor: colors.accent },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  filter: { paddingHorizontal: 10, minHeight: 44, justifyContent: 'center', borderRadius: 10, borderWidth: 1, borderColor: colors.line },
});
