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
const statusColors = { unknown: colors.muted, overdue: colors.danger, soon: colors.warning, normal: colors.accent };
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
    <View style={[layouts.card, layouts.stack]}>
      <Text style={styles.title}>Suivi et entretiens</Text>
      <Text style={layouts.body}>
        {daily.value == null ? 'Moyenne indisponible. Ajoutez deux relevés datés ou une estimation hebdomadaire.'
          : `${number.format(daily.value)} km/jour${daily.estimated ? ' · Estimation initiale' : ' · Relevés récents'}`}
      </Text>
      {tracking.catalogError && <ErrorView message={tracking.catalogError} onRetry={tracking.retryCatalog} />}
      {tracking.catalogLoading && <LoadingView message="Chargement des intervalles…" />}
      {tracking.plan.map((forecast) => {
        const { operation } = forecast;
        const tint = statusColors[forecast.status];
        return (
          <View key={operation} style={styles.operation}>
            <Text style={styles.name}>{operationLabels[operation]} · <Text style={{ color: tint }}>{statusLabels[forecast.status]}</Text></Text>
            <Text style={layouts.body}>
              {vehicle.maintenanceRules?.[operation] ? 'Intervalle personnalisé' : 'Intervalle de démonstration'}
            </Text>
            {forecast.status !== 'unknown' && (
              <>
                <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(forecast.progress * 100) }}
                  style={styles.track}>
                  <View style={[styles.fill, { width: `${forecast.progress * 100}%`, backgroundColor: tint }]} />
                </View>
                {forecast.nextMileage != null && <Text style={layouts.body}>
                  Seuil à {formatMileage(forecast.nextMileage)} · {forecast.remainingKm >= 0
                    ? `${formatMileage(forecast.remainingKm)} restants` : `${formatMileage(-forecast.remainingKm)} de dépassement`}
                </Text>}
                {forecast.dueDate != null && <Text style={layouts.body}>
                  Échéance · {formatDate(forecast.dueDate)}
                  {forecast.remainingDays > 0 ? ` · Dans ${forecast.remainingDays} j` : ''}
                </Text>}
                {forecast.dueDate == null && <Text style={layouts.body}>Date estimée indisponible.</Text>}
              </>
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.ink, fontWeight: '800', fontSize: 19 },
  name: { color: colors.ink, fontWeight: '700', fontSize: 16 },
  operation: { gap: 5, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 12 },
  track: { height: 7, backgroundColor: colors.line, borderRadius: 5, overflow: 'hidden' },
  fill: { height: '100%' },
});
