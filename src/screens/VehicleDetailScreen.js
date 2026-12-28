import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useDispatch, useSelector } from 'react-redux';
import QuickActions from '../components/QuickActions';
import Button from '../components/Button';
import { layouts, ScrollScreen } from '../components/Screen';
import { EmptyView, ErrorView } from '../components/StateView';
import { activeVehicle, removeVehicle, selectVehicle } from '../store/vehiclesSlice';
import { colors } from '../theme';
import { formatMileage } from '../utils/format';

function VehicleAttribute({ label, value }) {
  return (
    <View style={styles.attribute}>
      <Text style={layouts.body}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

export default function VehicleDetailScreen({ navigation, route }) {
  const vehicleId = route.params?.vehicleId;
  const vehicle = useSelector((state) => state.vehicles.items.find((item) => item.id === vehicleId));
  const selected = useSelector(activeVehicle)?.id === vehicleId;
  const busy = useSelector((state) => Boolean(state.vehicles.mutationId) || state.vehicles.loadStatus === 'loading');
  const dispatch = useDispatch();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState(null);

  async function deleteConfirmed() {
    setDeleting(true);
    setError(null);
    try {
      await dispatch(removeVehicle(vehicleId)).unwrap();
      navigation.goBack();
    } catch (failure) {
      setError(typeof failure === 'string' ? failure : 'Le véhicule n’a pas pu être supprimé. Réessayez.');
    } finally {
      setDeleting(false);
    }
  }

  function confirmDeletion() {
    Alert.alert('Retirer le véhicule ?', `Le véhicule ${vehicle.modelLabel} sera retiré du garage et son historique sera conservé.`, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Retirer', style: 'destructive', onPress: deleteConfirmed },
    ]);
  }

  if (!vehicle) {
    return (
      <ScrollScreen bottom>
        <EmptyView icon="car-outline" title="Véhicule introuvable" />
        <Button title="Retour" variant="secondary" onPress={() => navigation.goBack()} />
      </ScrollScreen>
    );
  }

  return (
    <ScrollScreen bottom>
      <View style={styles.heading}>
        <View style={styles.icon}><Ionicons name="car-sport-outline" color={colors.accent} size={27} /></View>
        <Text style={[layouts.title, styles.flex]}>{vehicle.modelLabel}</Text>
      </View>
      <View style={[layouts.card, layouts.stack]}>
        <VehicleAttribute label="Immatriculation" value={vehicle.licensePlate} />
        <VehicleAttribute label="Année de fabrication" value={vehicle.manufacturingYear} />
        <VehicleAttribute label="Kilométrage actuel" value={formatMileage(vehicle.currentMileage)} />
      </View>
      {selected ? <Text style={styles.selected}>Véhicule actif dans l’accueil</Text> : (
        <Button title="Définir comme véhicule actif" icon="checkmark-circle-outline" onPress={() => dispatch(selectVehicle(vehicleId))} />
      )}
      {error && <ErrorView message={error} />}
      <QuickActions vehicleId={vehicleId} />
      <Button title="Entretiens et suivi" icon="construct-outline"
        onPress={() => navigation.navigate('VehicleTracking', { vehicleId })} />
      <Button title="Échéances administratives" icon="calendar-outline" variant="secondary"
        onPress={() => navigation.navigate('Deadlines', { vehicleId })} />
      <Button title="Modifier" icon="create-outline" variant="secondary" disabled={busy}
        onPress={() => navigation.navigate('VehicleForm', { vehicleId })} />
      <Button title="Retirer du garage" icon="trash-outline" variant="danger" busy={deleting} disabled={busy} onPress={confirmDeletion} />
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  heading: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1 },
  icon: { backgroundColor: colors.accentSoft, borderRadius: 14, padding: 10 },
  attribute: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', columnGap: 15 },
  value: { color: colors.ink, fontSize: 15, fontWeight: '700', flexShrink: 1 },
  selected: { color: colors.accent, fontWeight: '700', fontSize: 14 },
});
