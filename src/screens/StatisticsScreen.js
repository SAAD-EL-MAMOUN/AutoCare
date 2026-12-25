import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import Button from '../components/Button';
import { layouts, Screen } from '../components/Screen';
import { EmptyView, ErrorView, LoadingView } from '../components/StateView';
import { allExpensesKey, fetchTracking, vehicleTracking } from '../store/trackingSlice';
import { colors } from '../theme';
import { expenseLabels, money, monthlyExpenses } from '../utils/expenses';
import { formatDate, operationLabels } from '../utils/maintenance';

const chartColors = { fuel: colors.accent, maintenance: '#805607' };

function ExpenseChart({ months, selectedMonth, onSelect }) {
  const max = Math.max(1, ...months.map((month) => month.fuel + month.maintenance));
  return (
    <View style={[layouts.card, layouts.stack]}>
      <Text style={styles.heading}>Six derniers mois</Text>
      <Text style={layouts.body}>Carburant en vert · Entretiens en ocre</Text>
      {months.map((month) => (
        <Pressable key={month.key} onPress={() => onSelect(selectedMonth === month.key ? null : month.key)}
          accessibilityRole="button" accessibilityState={{ selected: selectedMonth === month.key }}
          style={[styles.month, selectedMonth === month.key && styles.selected]}>
          <Text style={styles.label}>{month.label}</Text>
          <View style={styles.track}>
            {Object.keys(chartColors).map((type) => <View key={type} style={{
              width: `${month[type] / max * 100}%`, backgroundColor: chartColors[type],
            }} />)}
          </View>
          <Text style={styles.label}>{money.format(month.fuel + month.maintenance)} DH</Text>
        </Pressable>
      ))}
    </View>
  );
}

export default function StatisticsScreen() {
  const dispatch = useDispatch();
  const { expenses, error, status } = useSelector((state) => vehicleTracking(state, allExpensesKey));
  const vehicles = useSelector((state) => state.vehicles.items);
  const [type, setType] = useState(null);
  const [vehicleId, setVehicleId] = useState(null);
  const [month, setMonth] = useState(null);
  const [showVehicles, setShowVehicles] = useState(false);
  const refresh = useCallback(() => dispatch(fetchTracking(allExpensesKey)), [dispatch]);
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));
  const names = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle.modelLabel]));
  const selectedVehicle = names.get(vehicleId);
  const scoped = expenses.filter((item) => !selectedVehicle || item.vehicleId === vehicleId);
  const filtered = scoped.filter((item) => (!type || item.type === type)
    && (!month || new Date(item.date).toISOString().startsWith(month)));

  function chooseVehicle(id) {
    setVehicleId(id);
    setShowVehicles(false);
  }

  return (
    <Screen top>
      <FlatList data={filtered} keyExtractor={(item) => item.id} contentContainerStyle={layouts.list}
        refreshControl={<RefreshControl refreshing={status === 'loading' && expenses.length > 0} onRefresh={refresh} />}
        ListHeaderComponent={<View style={layouts.stack}>
          <Text style={layouts.title}>Statistiques</Text>
          {error && <ErrorView message={error} onRetry={refresh} />}
          {status === 'loading' && expenses.length === 0 && <LoadingView message="Chargement des dépenses…" />}
          <Button title={selectedVehicle ?? 'Tous les véhicules'} icon="chevron-down" variant="secondary" onPress={() => setShowVehicles(!showVehicles)} />
          {showVehicles && <View style={layouts.stack}>
            <Button title="Tous les véhicules" variant="secondary" onPress={() => chooseVehicle(null)} />
            {vehicles.map((vehicle) => <Button key={vehicle.id} title={`${vehicle.modelLabel} · ${vehicle.licensePlate}`}
              variant="secondary" onPress={() => chooseVehicle(vehicle.id)} />)}
          </View>}
          <ExpenseChart months={monthlyExpenses(scoped)} selectedMonth={month} onSelect={setMonth} />
          <Text style={styles.heading}>Historique des dépenses</Text>
          {month && <Button title="Afficher toutes les périodes" variant="secondary" onPress={() => setMonth(null)} />}
          <View style={styles.filters}>
            {[[null, 'Tout'], ...Object.entries(expenseLabels)].map(([id, label]) => (
              <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected: id === type }}
                onPress={() => setType(id)} style={[styles.filter, id === type && styles.selected]}>
                <Text style={styles.label}>{label}</Text>
              </Pressable>
            ))}
          </View>
        </View>}
        ListEmptyComponent={status === 'ready' ? <EmptyView title="Aucune dépense pour ces filtres" /> : null}
        renderItem={({ item }) => <View style={layouts.card}>
          <Text style={styles.heading}>{item.operation ? operationLabels[item.operation] : expenseLabels[item.type]} · {money.format(item.cost)} DH</Text>
          <Text style={layouts.body}>{formatDate(item.date)} · {names.get(item.vehicleId) ?? 'Véhicule archivé'}</Text>
        </View>}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  month: { paddingVertical: 7, paddingHorizontal: 6, borderRadius: 8, flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  track: { flexGrow: 1, minWidth: 55, flexBasis: 60, height: 10, flexDirection: 'row', overflow: 'hidden', backgroundColor: colors.line, borderRadius: 5 },
  label: { color: colors.ink, fontSize: 13 },
  selected: { backgroundColor: colors.accentSoft },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  filter: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: colors.line },
});
