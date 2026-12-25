import { FlatList, RefreshControl, Text, View } from 'react-native';
import { useSelector } from 'react-redux';
import Button from '../components/Button';
import { layouts, Screen } from '../components/Screen';
import { EmptyView } from '../components/StateView';
import TrackingSummary, { useVehicleTracking } from '../components/TrackingSummary';
import { formatMileage } from '../utils/format';
import { formatDate, operationLabels } from '../utils/maintenance';
import { fuelConsumption, money } from '../utils/expenses';

export default function VehicleTrackingScreen({ navigation, route }) {
  const vehicleId = route.params?.vehicleId;
  const vehicle = useSelector((state) => state.vehicles.items.find((item) => item.id === vehicleId));
  const tracking = useVehicleTracking(vehicle);
  if (!vehicle) return <Screen><EmptyView title="Véhicule introuvable" /></Screen>;

  const fuelIds = new Set(tracking.expenses.filter((entry) => entry.type === 'fuel').map((entry) => entry.id));
  const history = [...tracking.logs.filter((entry) => !fuelIds.has(entry.id)), ...tracking.expenses]
    .sort((a, b) => b.date - a.date || b.createdAt - a.createdAt);
  const consumption = fuelConsumption(tracking.expenses);
  const open = (mode) => navigation.navigate('TrackingForm', { vehicleId, mode });
  return (
    <Screen bottom>
      <FlatList
        data={history}
        contentContainerStyle={layouts.list}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={tracking.status === 'loading'} onRefresh={tracking.refresh} />}
        ListHeaderComponent={<View style={layouts.stack}>
          <Text style={layouts.title}>{vehicle.modelLabel}</Text>
          <Button title="Ajouter un relevé" icon="speedometer-outline" onPress={() => open('mileage')} />
          <Button title="Enregistrer un plein" icon="water-outline" variant="secondary" onPress={() => open('fuel')} />
          <Button title="Enregistrer un entretien" icon="construct-outline" variant="secondary" onPress={() => open('maintenance')} />
          <Button title="Modifier les intervalles et l’estimation" variant="secondary" onPress={() => open('settings')} />
          <TrackingSummary tracking={tracking} vehicle={vehicle} />
          <View style={layouts.card}>
            <Text style={layouts.body}>{consumption
              ? `Dernière consommation mesurée · ${money.format(consumption.value)} L/100 km sur ${formatMileage(consumption.distance)}`
              : 'La consommation s’affiche après deux pleins complets séparés par une distance parcourue.'}</Text>
          </View>
          <Text style={layouts.title}>Historique</Text>
        </View>}
        ListEmptyComponent={tracking.status === 'ready' ? <EmptyView title="Aucun relevé ni entretien enregistré" /> : null}
        renderItem={({ item }) => <View style={layouts.card}>
          <Text style={layouts.body}>
            {item.type === 'fuel' ? (item.fullTank ? 'Plein complet' : 'Plein partiel')
              : item.operation ? operationLabels[item.operation] : 'Relevé kilométrique'} · {formatDate(item.date)}
          </Text>
          <Text style={layouts.body}>
            {formatMileage(item.mileage)}{item.type === 'fuel' ? ` · ${money.format(item.liters)} L` : ''}
            {item.cost != null ? ` · ${money.format(item.cost)} DH` : ''}
          </Text>
        </View>}
      />
    </Screen>
  );
}
