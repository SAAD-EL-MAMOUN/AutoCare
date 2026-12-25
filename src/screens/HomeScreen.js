import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useDispatch, useSelector } from 'react-redux';
import Button from '../components/Button';
import { layouts, ScrollScreen } from '../components/Screen';
import { EmptyView, ErrorView, LoadingView } from '../components/StateView';
import TrackingSummary, { useVehicleTracking } from '../components/TrackingSummary';
import { activeVehicle, loadVehicles } from '../store/vehiclesSlice';
import { colors } from '../theme';
import { formatMileage } from '../utils/format';

export default function HomeScreen({ navigation }) {
  const dispatch = useDispatch();
  const vehicle = useSelector(activeVehicle);
  const tracking = useVehicleTracking(vehicle);
  const { loadStatus, loadError, items } = useSelector((state) => state.vehicles);
  const loading = !vehicle && ['idle', 'loading'].includes(loadStatus);

  return (
    <ScrollScreen top>
      <Text style={layouts.title}>Accueil</Text>
      {loading && <LoadingView message="Chargement du garage…" />}
      {loadError && <ErrorView message={loadError} onRetry={() => dispatch(loadVehicles())} />}
      {vehicle && (
        <>
          <View style={styles.hero}>
            <View style={styles.heroHeading}>
              <Text style={styles.kicker}>Véhicule actif</Text>
              <Ionicons name="car-sport-outline" color={colors.darkMuted} size={29} />
            </View>
            <Text style={styles.vehicle}>{vehicle.modelLabel}</Text>
            <Text style={styles.kicker}>{vehicle.licensePlate} · {vehicle.manufacturingYear}</Text>
            <View style={styles.mileage}>
              <Text style={styles.kicker}>Kilométrage actuel</Text>
              <Text style={styles.number}>{formatMileage(vehicle.currentMileage)}</Text>
            </View>
          </View>
          <Button title="Voir le véhicule" icon="arrow-forward"
            onPress={() => navigation.navigate('VehicleDetail', { vehicleId: vehicle.id })} />
          <TrackingSummary vehicle={vehicle} tracking={tracking} />
          <Button title="Ouvrir le suivi" icon="construct-outline" variant="secondary"
            onPress={() => navigation.navigate('VehicleTracking', { vehicleId: vehicle.id })} />
          {items.length > 1 && <Button title="Voir le garage" icon="car-outline" variant="secondary"
            onPress={() => navigation.navigate('Garage')} />}
        </>
      )}
      {!vehicle && !loading && !loadError && (
        <>
          <EmptyView icon="car-outline" title="Aucun véhicule" message="Ajoutez un véhicule pour retrouver son kilométrage ici." />
          <Button title="Ajouter un véhicule" icon="add" onPress={() => navigation.navigate('VehicleForm')} />
        </>
      )}
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.ink, borderRadius: 20, padding: 20, gap: 6 },
  heroHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  kicker: { color: colors.darkMuted, fontSize: 14, fontWeight: '600' },
  vehicle: { color: colors.surface, fontSize: 25, fontWeight: '800' },
  mileage: { borderTopWidth: 1, borderTopColor: '#3F5E55', marginTop: 10, paddingTop: 13, gap: 4 },
  number: { color: colors.surface, fontSize: 32, fontWeight: '800', fontVariant: ['tabular-nums'] },
});
