import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { operationIcons } from './ActivityCard';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { loadCatalog } from '../store/catalogSlice';
import { fetchTracking, vehicleTracking } from '../store/trackingSlice';
import { dailyDistance, demonstrationRules, formatDate, operationLabels, parseDate, maintenancePlan, todayDate } from '../utils/maintenance';
import { formatMileage } from '../utils/format';
import { colors } from '../theme';
import { layouts } from './Screen';
import { ErrorView, LoadingView } from './StateView';

export function useVehicleTracking(vehicle) {
  const id = vehicle?.id;
  const dispatch = useDispatch();
  const tracking = useSelector((state) => vehicleTracking(state, id));
  const catalog = useSelector((state) => state.catalog);
  useEffect(() => {
    if (id && tracking.status === 'idle') dispatch(fetchTracking(id));
  }, [dispatch, id, tracking.status]);
  useEffect(() => {
    if (vehicle?.modelId && catalog.status === 'idle') dispatch(loadCatalog());
  }, [dispatch, vehicle?.modelId, catalog.status]);

  const model = catalog.items.find((item) => item.id === vehicle?.modelId);
  const rules = { ...(vehicle?.modelId ? model?.defaultMaintenanceRules : demonstrationRules), ...vehicle?.maintenanceRules };
  const daily = dailyDistance(tracking.logs, vehicle?.weeklyEstimate);
  const plan = maintenancePlan(rules, tracking.expenses, vehicle?.currentMileage, daily.value, parseDate(todayDate()));
  return {
    ...tracking, daily, plan,
    catalogLoading: vehicle?.modelId && ['idle', 'loading'].includes(catalog.status),
    catalogError: vehicle?.modelId && (catalog.error || (catalog.status === 'ready' && !model ? 'Modèle absent du catalogue.' : null)),
    retryCatalog: () => dispatch(loadCatalog()),
    refresh: () => dispatch(fetchTracking(id)),
  };
}

const statusLabels = { unknown: 'Historique manquant', overdue: 'À faire', soon: 'Bientôt', normal: 'À jour' };
const statusColors = { unknown: colors.muted, overdue: colors.danger, soon: colors.warning, normal: colors.success };
const number = new Intl.NumberFormat('fr-MA', { maximumFractionDigits: 1 });

export function MaintenancePreview({ tracking }) {
  if (tracking.error || tracking.catalogError) return <Text style={layouts.body}>Suivi indisponible</Text>;
  if (tracking.status !== 'ready' || tracking.catalogLoading) return <Text style={layouts.body}>Calcul en cours…</Text>;
  const next = tracking.plan[0];
  if (!next || next.status === 'unknown') return <Text style={layouts.body}>Aucun entretien suivi</Text>;
  return <Text style={{ color: statusColors[next.status], fontWeight: '600' }}>
    {operationLabels[next.operation]} · {statusLabels[next.status]}
  </Text>;
}

export default function TrackingSummary({ vehicle, tracking }) {
  if (tracking.error) return <ErrorView message={tracking.error} onRetry={tracking.refresh} />;
  if (tracking.status !== 'ready') return <LoadingView message="Calcul du suivi…" />;

  const { daily } = tracking;
  return (
    <View style={layouts.stack}>
      <Text style={layouts.section}>Prochains entretiens</Text>
      <Text style={layouts.body}>
        {daily.value == null ? 'Moyenne indisponible. Ajoutez deux relevés datés ou une estimation hebdomadaire.'
          : `${number.format(daily.value)} km/jour${daily.estimated ? ' · Estimation initiale' : ' · Relevés récents'}`}
      </Text>
      {tracking.catalogError && <ErrorView message={tracking.catalogError} onRetry={tracking.retryCatalog} />}
      {tracking.catalogLoading && <LoadingView message="Chargement des intervalles…" />}
      {tracking.plan.map((forecast) => (
        <MaintenanceCard key={forecast.operation} forecast={forecast}
          custom={Boolean(vehicle.maintenanceRules?.[forecast.operation])} />
      ))}
    </View>
  );
}

export function MaintenanceCard({ forecast, custom, compact = false }) {
  const { operation, status, last, remainingKm, nextMileage, dueDate, progress } = forecast;
  const tint = statusColors[status];
  return (
    <View style={compact ? styles.content : [layouts.card, styles.content]}>
      <View style={styles.header}>
        <MaterialCommunityIcons name={operationIcons[operation]} color={colors.accent} size={24} />
        <Text style={styles.name}>{operationLabels[operation]}</Text>
        <Text style={[styles.badge, { color: tint }]}>{statusLabels[status]}</Text>
      </View>
      {!compact && <Text style={styles.meta}>{custom ? 'Intervalle personnalisé' : 'Intervalle de démonstration'}</Text>}
      {last && <>
        {!compact && <Text style={styles.meta}>Dernier entretien le {formatDate(last.date)} à {formatMileage(last.mileage)}</Text>}
        {!compact && nextMileage != null && <Text style={layouts.body}>Prochain seuil · {formatMileage(nextMileage)}</Text>}
        <View style={layouts.row}>
          {remainingKm != null && <Text style={styles.detail}>{remainingKm < 0
            ? formatMileage(-remainingKm) + ' de dépassement' : formatMileage(remainingKm) + ' restants'}</Text>}
          {dueDate != null && <Text style={styles.meta}>{formatDate(dueDate)}</Text>}
        </View>
        <View accessibilityRole="progressbar" accessibilityLabel={operationLabels[operation]}
          accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }} style={styles.track}>
          <View style={{ height: '100%', width: `${progress * 100}%`, backgroundColor: tint }} />
        </View>
        {!compact && dueDate == null && <Text style={styles.meta}>Date estimée indisponible.</Text>}
      </>}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: 9 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  name: { color: colors.ink, fontWeight: '700', fontSize: 16, flexGrow: 1 },
  badge: { backgroundColor: colors.raised, paddingVertical: 4, paddingHorizontal: 9, borderRadius: 12, fontWeight: '600', fontSize: 13 },
  meta: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  detail: { color: colors.ink, fontSize: 14 },
  track: { height: 6, backgroundColor: colors.line, borderRadius: 5, overflow: 'hidden' },
});
