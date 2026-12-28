import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useDispatch, useSelector } from 'react-redux';
import Button from '../components/Button';
import QuickActions from '../components/QuickActions';
import VehiclePicker from '../components/VehiclePicker';
import { layouts, ScrollScreen } from '../components/Screen';
import { EmptyView, ErrorView, LoadingView } from '../components/StateView';
import { MaintenancePreview, useVehicleTracking } from '../components/TrackingSummary';
import { activeVehicle, loadVehicles, selectVehicle } from '../store/vehiclesSlice';
import { fetchDeadlines } from '../store/deadlinesSlice';
import { colors } from '../theme';
import { formatMileage } from '../utils/format';
import { money, monthlyExpenses } from '../utils/expenses';
import { deadlineStatus } from '../utils/deadlines';
import { formatDate, parseDate, todayDate } from '../utils/maintenance';

function SummaryRow({ title, icon, onPress, children }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <Ionicons name={icon} size={22} color={colors.accent} />
      <View style={styles.info}>
        <Text style={styles.label}>{title}</Text>
        {children}
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.muted} />
    </Pressable>
  );
}

export default function HomeScreen({ navigation }) {
  const dispatch = useDispatch();
  const vehicle = useSelector(activeVehicle);
  const tracking = useVehicleTracking(vehicle);
  const { items: deadlines, error, status } = useSelector((state) => state.deadlines);
  const { loadStatus, loadError, items } = useSelector((state) => state.vehicles);
  const loading = !vehicle && ['idle', 'loading'].includes(loadStatus);
  const [month] = monthlyExpenses(tracking.expenses, new Date(), 1);
  const today = parseDate(todayDate());
  const dates = deadlines.filter((item) => item.vehicleId === vehicle?.id);
  const expired = dates.filter((item) => item.date < today).length;
  const next = dates.find((item) => item.date >= today);
  const first = tracking.plan[0];
  const ready = tracking.status === 'ready';
  const vehicleId = vehicle?.id;
  const open = (screen) => navigation.navigate(screen, { vehicleId });

  return (
    <ScrollScreen top>
      <View style={layouts.row}>
        <Text style={layouts.title}>Accueil</Text>
        {items.length > 1 && <VehiclePicker vehicles={items} selectedId={vehicleId}
          onSelect={(id) => dispatch(selectVehicle(id))} />}
      </View>
      {loading && <LoadingView message="Chargement du garage…" />}
      {loadError && <ErrorView message={loadError} onRetry={() => dispatch(loadVehicles())} />}
      {vehicle && (
        <>
          <Pressable accessibilityRole="button" accessibilityHint="Ouvrir la fiche du véhicule"
            onPress={() => open('VehicleDetail')} style={styles.hero}>
            <View style={styles.identity}>
              <Ionicons name="car-sport-outline" color={colors.darkMuted} size={30} />
              <View style={styles.info}>
                <Text style={styles.vehicle}>{vehicle.modelLabel}</Text>
                <Text style={styles.caption}>{vehicle.licensePlate} · {vehicle.manufacturingYear}</Text>
              </View>
              <Ionicons name="chevron-forward" color={colors.darkMuted} size={20} />
            </View>
            <View style={[layouts.row, styles.metrics]}>
              <View>
                <Text style={styles.caption}>Compteur</Text>
                <Text style={styles.number}>{formatMileage(vehicle.currentMileage)}</Text>
              </View>
              <View>
                <Text style={styles.caption}>{tracking.daily.estimated ? 'Estimation' : 'Moyenne'}</Text>
                <Text style={styles.number}>{ready && tracking.daily.value != null
                  ? money.format(tracking.daily.value) + ' km/j' : '—'}</Text>
              </View>
            </View>
          </Pressable>
          <Text style={layouts.section}>Ajouter</Text>
          <QuickActions vehicleId={vehicleId} />
          {tracking.error && <ErrorView message={tracking.error} onRetry={tracking.refresh} />}
          {tracking.catalogError && <ErrorView message={tracking.catalogError} onRetry={tracking.retryCatalog} />}
          {error && <ErrorView message={error} onRetry={() => dispatch(fetchDeadlines())} />}
          <View style={styles.summary}>
            <SummaryRow title="Entretiens et suivi" icon="construct-outline" onPress={() => open('VehicleTracking')}>
              <MaintenancePreview tracking={tracking} />
              {ready && first?.dueDate != null && <Text style={layouts.body}>Échéance le {formatDate(first.dueDate)}</Text>}
              {ready && first?.remainingKm > 0 && first.dueDate == null &&
                <Text style={layouts.body}>Dans {formatMileage(first.remainingKm)}</Text>}
            </SummaryRow>
            <SummaryRow title="Échéances administratives" icon="calendar-outline" onPress={() => open('Deadlines')}>
              {expired > 0 && <Text style={styles.expired}>{expired === 1 ? '1 échéance expirée' : expired + ' échéances expirées'}</Text>}
              <Text style={layouts.body}>{error ? 'Échéances indisponibles' : status !== 'ready' ? 'Chargement…'
                : next ? next.label + ' · ' + deadlineStatus(next.date, today).label : 'Aucune échéance à venir'}</Text>
            </SummaryRow>
            <SummaryRow title="Dépenses du mois" icon="wallet-outline"
              onPress={() => navigation.navigate('ExpenseHistory', { vehicleId, month: month.key })}>
              {ready ? <>
                <Text style={styles.amount}>{money.format(month.fuel + month.maintenance)} DH</Text>
                <Text style={layouts.body}>Carburant {money.format(month.fuel)} DH · Entretien {money.format(month.maintenance)} DH</Text>
              </> : <Text style={layouts.body}>{tracking.error ? 'Montant indisponible' : 'Chargement…'}</Text>}
            </SummaryRow>
          </View>
        </>
      )}
      {!vehicle && !loading && !loadError && <>
        <EmptyView icon="car-outline" title="Bienvenue sur AutoCare" message="Ajoutez votre première voiture pour suivre vos dépenses et vos entretiens." />
        <Button title="Ajouter un véhicule" icon="add" onPress={() => navigation.navigate('VehicleForm')} />
      </>}
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.ink, borderRadius: 16, padding: 18, gap: 16 },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  info: { flex: 1, gap: 4 },
  caption: { color: colors.darkMuted, fontSize: 14 },
  vehicle: { color: colors.surface, fontSize: 20, fontWeight: '700' },
  metrics: { borderTopWidth: 1, borderTopColor: '#3F5E55', paddingTop: 13 },
  number: { color: colors.surface, fontSize: 20, fontWeight: '700', marginTop: 3 },
  summary: { borderRadius: 14, backgroundColor: colors.surface, overflow: 'hidden', borderColor: colors.line, borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 15, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  pressed: { backgroundColor: colors.accentSoft },
  label: { color: colors.ink, fontWeight: '700', fontSize: 16 },
  expired: { color: colors.danger, fontWeight: '600' },
  amount: { color: colors.accent, fontSize: 21, fontWeight: '700' },
});
