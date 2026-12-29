import { useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useSelector } from 'react-redux';
import ActivityCard from '../components/ActivityCard';
import QuickActions from '../components/QuickActions';
import Button from '../components/Button';
import { layouts, Screen } from '../components/Screen';
import { EmptyView, ErrorView, LoadingView } from '../components/StateView';
import TrackingSummary, { useVehicleTracking } from '../components/TrackingSummary';
import { colors } from '../theme';
import { formatMileage } from '../utils/format';
import { vehicleActivities } from '../utils/activities';
import { fuelConsumption, money, monthlyExpenses } from '../utils/expenses';

const sections = { maintenance: 'Entretiens', history: 'Historique' };
const filters = { all: 'Tout', mileage: 'Relevés', fuel: 'Pleins', maintenance: 'Entretiens' };

function Tabs({ options, value, onChange, small }) {
  return (
    <View style={styles.tabs}>
      {Object.entries(options).map(([id, label]) => (
        <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: id === value }}
          onPress={() => onChange(id)} style={[styles.tab, id === value && styles.active]}>
          <Text style={[styles.label, small && styles.small, id === value && styles.selected]}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export default function VehicleTrackingScreen({ navigation, route }) {
  const vehicleId = route.params?.vehicleId;
  const vehicle = useSelector((state) => state.vehicles.items.find((item) => item.id === vehicleId));
  const tracking = useVehicleTracking(vehicle);
  const [section, setSection] = useState(route.params?.section ?? 'maintenance');
  const [filter, setFilter] = useState('all');
  if (!vehicle) return <Screen><EmptyView title="Véhicule introuvable" /></Screen>;

  const history = section === 'history';
  const ready = tracking.status === 'ready';
  const [month] = monthlyExpenses(tracking.expenses, new Date(), 1);
  const consumption = fuelConsumption(tracking.expenses);
  return (
    <Screen bottom>
      <FlatList
        data={history ? vehicleActivities(tracking.logs, tracking.expenses, filter) : []}
        contentContainerStyle={layouts.list}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={tracking.status === 'loading'} onRefresh={tracking.refresh} />}
        ListHeaderComponent={<View style={layouts.stack}>
          <View style={[layouts.card, { gap: 6 }]}>
            <Text style={layouts.section}>{vehicle.modelLabel}</Text>
            <Text style={layouts.body}>{vehicle.licensePlate} · {formatMileage(vehicle.currentMileage)}</Text>
            {ready && <View style={layouts.row}>
              <Text style={layouts.body}>Dépenses du mois</Text>
              <Text style={layouts.section}>{money.format(month.fuel + month.maintenance)} DH</Text>
            </View>}
          </View>
          <QuickActions vehicleId={vehicleId} />
          <Tabs options={sections} value={section} onChange={setSection} />
          {history ? <>
            <Tabs options={filters} value={filter} onChange={setFilter} small />
            {tracking.error && <ErrorView message={tracking.error} onRetry={tracking.refresh} />}
            {!ready && !tracking.error && <LoadingView message="Chargement de l’historique…" />}
            {ready && (filter === 'all' || filter === 'fuel') && <Text style={layouts.body}>{consumption
              ? `Consommation · ${money.format(consumption.value)} L/100 km sur ${formatMileage(consumption.distance)}`
              : 'La consommation sera calculée après deux pleins complets séparés par une distance parcourue.'}</Text>}
          </> : <>
            <Button title="Intervalles et estimation" icon="options-outline" variant="secondary"
              onPress={() => navigation.navigate('TrackingForm', { vehicleId, mode: 'settings' })} />
            <TrackingSummary tracking={tracking} vehicle={vehicle} />
          </>}
        </View>}
        ListEmptyComponent={history && ready ? <EmptyView title="Aucune activité pour cette sélection" /> : null}
        renderItem={({ item }) => <ActivityCard item={item} />}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 3, backgroundColor: colors.surface, borderRadius: 14, padding: 4 },
  tab: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', minHeight: 44, borderRadius: 10, paddingHorizontal: 6 },
  active: { backgroundColor: colors.accent },
  label: { fontWeight: '600', fontSize: 15, color: colors.ink },
  small: { fontSize: 13 },
  selected: { color: colors.onAccent },
});
