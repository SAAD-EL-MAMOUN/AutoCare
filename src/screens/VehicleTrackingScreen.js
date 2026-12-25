import { FlatList, RefreshControl, Text, View } from 'react-native';
import { useSelector } from 'react-redux';
import Button from '../components/Button';
import { layouts, Screen } from '../components/Screen';
import { EmptyView } from '../components/StateView';
import TrackingSummary, { useVehicleTracking } from '../components/TrackingSummary';
import { formatMileage } from '../utils/format';
import { formatDate, operationLabels } from '../utils/maintenance';

const money = new Intl.NumberFormat('fr-MA', { maximumFractionDigits: 2 });

export default function VehicleTrackingScreen({ navigation, route }) {
  const vehicleId = route.params?.vehicleId;
  const vehicle = useSelector((state) => state.vehicles.items.find((item) => item.id === vehicleId));
  const tracking = useVehicleTracking(vehicle);
  if (!vehicle) return <Screen><EmptyView title="Véhicule introuvable" /></Screen>;

  const history = [...tracking.logs, ...tracking.expenses].sort((a, b) => b.date - a.date || b.createdAt - a.createdAt);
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
          <Button title="Enregistrer un entretien" icon="construct-outline" variant="secondary" onPress={() => open('maintenance')} />
          <Button title="Modifier les intervalles et l’estimation" variant="secondary" onPress={() => open('settings')} />
          <TrackingSummary tracking={tracking} vehicle={vehicle} />
          <Text style={layouts.title}>Historique</Text>
        </View>}
        ListEmptyComponent={tracking.status === 'ready' ? <EmptyView title="Aucun relevé ni entretien enregistré" /> : null}
        renderItem={({ item }) => <View style={layouts.card}>
          <Text style={layouts.body}>
            {item.operation ? operationLabels[item.operation] : 'Relevé kilométrique'} · {formatDate(item.date)}
          </Text>
          <Text style={layouts.body}>
            {formatMileage(item.mileage)}{item.operation ? ` · ${money.format(item.cost)} DH` : ''}
          </Text>
        </View>}
      />
    </Screen>
  );
}
