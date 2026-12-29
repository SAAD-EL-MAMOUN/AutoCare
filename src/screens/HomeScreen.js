import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useDispatch, useSelector } from 'react-redux';
import ActivityCard from '../components/ActivityCard';
import Button from '../components/Button';
import MetricCard from '../components/MetricCard';
import QuickActions from '../components/QuickActions';
import VehiclePicker from '../components/VehiclePicker';
import { layouts, ScrollScreen } from '../components/Screen';
import { EmptyView, ErrorView, LoadingView } from '../components/StateView';
import { MaintenanceCard, useVehicleTracking } from '../components/TrackingSummary';
import { activeVehicle, loadVehicles, selectVehicle } from '../store/vehiclesSlice';
import { fetchDeadlines } from '../store/deadlinesSlice';
import { colors } from '../theme';
import { formatMileage } from '../utils/format';
import { money, monthlyExpenses } from '../utils/expenses';
import { vehicleActivities } from '../utils/activities';
import { deadlineStatus } from '../utils/deadlines';
import { formatDate, parseDate, todayDate } from '../utils/maintenance';

function SectionLink({ title, link, onPress }) {
  return (
    <Pressable accessibilityRole="button" style={[layouts.row, styles.link]} onPress={onPress}>
      <Text style={layouts.section}>{title}</Text>
      <Text style={styles.action}>{link}  ›</Text>
    </Pressable>
  );
}

export default function HomeScreen({ navigation }) {
  const dispatch = useDispatch();
  const vehicle = useSelector(activeVehicle);
  const tracking = useVehicleTracking(vehicle);
  const { items: deadlines, error, status } = useSelector((state) => state.deadlines);
  const { loadStatus, loadError, items } = useSelector((state) => state.vehicles);
  const vehicleId = vehicle?.id;
  const loading = !vehicle && ['idle', 'loading'].includes(loadStatus);
  const ready = tracking.status === 'ready';
  const [month] = monthlyExpenses(tracking.expenses, new Date(), 1);
  const today = parseDate(todayDate());
  const dates = deadlines.filter((item) => item.vehicleId === vehicleId);
  const expired = dates.filter((item) => item.date < today).length;
  const next = dates.find((item) => item.date >= today);
  const reminder = next && deadlineStatus(next.date, today);
  const recent = vehicleActivities(tracking.logs, tracking.expenses).slice(0, 3);
  const priority = tracking.plan.find((item) => item.status !== 'unknown');
  const open = (screen) => navigation.navigate(screen, { vehicleId });

  return (
    <ScrollScreen top>
      <View style={layouts.row}>
        <Text style={layouts.title}>Auto<Text style={styles.brand}>Care</Text></Text>
        {items.length > 1 && <VehiclePicker vehicles={items} selectedId={vehicleId}
          onSelect={(id) => dispatch(selectVehicle(id))} />}
      </View>
      {loading && <LoadingView message="Chargement du garage…" />}
      {loadError && <ErrorView message={loadError} onRetry={() => dispatch(loadVehicles())} />}
      {vehicle && <>
        <View style={styles.dashboard}>
          <Pressable accessibilityRole="button" accessibilityHint="Ouvrir la fiche du véhicule"
            onPress={() => open('VehicleDetail')} style={styles.identity}>
            <Ionicons name="car-sport" color={colors.accent} size={28} />
            <View style={{ flex: 1 }}>
              <Text style={layouts.section}>{vehicle.modelLabel}</Text>
              <Text style={styles.meta}>{vehicle.licensePlate} · {vehicle.manufacturingYear}</Text>
            </View>
            <Ionicons name="chevron-forward" color={colors.muted} size={18} />
          </Pressable>
          <View style={styles.metrics}>
            <MetricCard icon="speedometer" label="Compteur" tint={colors.success} value={formatMileage(vehicle.currentMileage)} />
            <MetricCard icon="road-variant" label={tracking.daily.estimated ? 'Estimation' : 'Moyenne'}
              value={ready && tracking.daily.value != null ? money.format(tracking.daily.value) + ' km/j' : '—'} />
            <MetricCard icon="wallet-outline" label="Ce mois" tint={colors.fuel}
              value={ready ? money.format(month.fuel + month.maintenance) + ' DH' : '—'} />
          </View>
          <SectionLink title="Dépenses du mois" link="Détail"
            onPress={() => navigation.navigate('ExpenseHistory', { vehicleId, month: month.key })} />
        </View>
        <View style={styles.group}>
          <Text style={layouts.section}>Ajouter</Text>
          <QuickActions vehicleId={vehicleId} />
        </View>
        {tracking.error && <ErrorView message={tracking.error} onRetry={tracking.refresh} />}
        {tracking.catalogError && <ErrorView message={tracking.catalogError} onRetry={tracking.retryCatalog} />}
        {!ready && !tracking.error && <LoadingView message="Chargement du suivi…" />}
        <View style={styles.group}>
          <SectionLink title="Prochains rappels" link="Entretiens" onPress={() => open('VehicleTracking')} />
          <View style={[layouts.card, styles.group]}>
            {ready && !tracking.catalogError && !tracking.catalogLoading && (
              priority ? <MaintenanceCard compact forecast={priority} />
                : <Text style={layouts.body}>Ajoutez un entretien pour connaître sa prochaine échéance.</Text>
            )}
            {tracking.catalogLoading && <LoadingView message="Chargement des intervalles…" />}
            <Pressable accessibilityRole="button" onPress={() => navigation.navigate(dates.length || status !== 'ready' ? 'Deadlines' : 'DeadlineForm', { vehicleId })} style={styles.deadlines}>
              <View style={layouts.row}>
                <Text style={styles.name}>Échéances administratives</Text>
                <Ionicons name="chevron-forward" color={colors.accent} size={18} />
              </View>
              {status === 'ready' && expired > 0 && <Text style={styles.expired}>
                {expired === 1 ? '1 échéance expirée' : expired + ' échéances expirées'}
              </Text>}
              {status === 'ready' && (next ? <View style={layouts.row}>
                <Text style={styles.meta}>{next.label} · {formatDate(next.date)}</Text>
                <Text style={{ color: reminder.days <= next.leadDays ? colors.warning : colors.success }}>
                  {reminder.label}
                </Text>
              </View> : <Text style={styles.action}>{expired ? 'Gérer les échéances' : '+ Ajouter une échéance'}</Text>)}
              {status === 'loading' && <Text style={styles.meta}>Chargement…</Text>}
            </Pressable>
            {error && <ErrorView message={error} onRetry={() => dispatch(fetchDeadlines())} />}
          </View>
        </View>
        <View style={styles.group}>
          <SectionLink title="Activités récentes" link="Voir tout"
            onPress={() => navigation.navigate('VehicleTracking', { vehicleId, section: 'history' })} />
          {ready && recent.map((item) => <ActivityCard key={item.id} item={item} />)}
          {ready && !recent.length && <Text style={layouts.body}>Vos relevés, pleins et entretiens apparaîtront ici.</Text>}
        </View>
      </>}
      {!vehicle && !loading && !loadError && <>
        <EmptyView icon="car-outline" title="Bienvenue sur AutoCare" message="Ajoutez votre première voiture pour suivre vos dépenses et vos entretiens." />
        <Button title="Ajouter un véhicule" icon="add" onPress={() => navigation.navigate('VehicleForm')} />
      </>}
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  expired: { color: colors.danger, fontWeight: '600' },
  brand: { color: colors.accent },
  dashboard: { borderRadius: 18, paddingHorizontal: 12, backgroundColor: colors.surface },
  identity: { flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 13 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 14, paddingVertical: 16,
    borderColor: colors.line, borderTopWidth: 1, borderBottomWidth: 1 },
  link: { minHeight: 44, alignContent: 'center' },
  group: { gap: 9 },
  action: { color: colors.accent, fontWeight: '600', fontSize: 14 },
  name: { color: colors.ink, fontWeight: '600', fontSize: 15, flexShrink: 1 },
  meta: { color: colors.muted, fontSize: 13, marginTop: 3 },
  deadlines: { borderTopWidth: 1, borderColor: colors.line, paddingTop: 13, gap: 7, marginTop: 5 },
});
