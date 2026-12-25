import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { loadCatalog } from '../store/catalogSlice';
import { fetchTracking, vehicleTracking } from '../store/trackingSlice';
import { dailyDistance, demonstrationRules, formatDate, operationLabels, parseDate, predictMaintenance, todayDate } from '../utils/maintenance';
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
  return {
    ...tracking,
    rules: { ...(vehicle?.modelId ? model?.defaultMaintenanceRules : demonstrationRules), ...vehicle?.maintenanceRules },
    catalogError: vehicle?.modelId && catalog.error,
    retryCatalog: () => dispatch(loadCatalog()),
    refresh: () => dispatch(fetchTracking(id)),
  };
}

const statusLabels = { unknown: 'Historique manquant', overdue: 'À faire', soon: 'Bientôt', normal: 'À jour' };
const statusColors = { unknown: colors.muted, overdue: colors.danger, soon: '#925400', normal: colors.accent };
const number = new Intl.NumberFormat('fr-MA', { maximumFractionDigits: 1 });

export default function TrackingSummary({ vehicle, tracking }) {
  if (tracking.error) return <ErrorView message={tracking.error} onRetry={tracking.refresh} />;
  if (tracking.status !== 'ready') return <LoadingView message="Calcul du suivi…" />;

  const daily = dailyDistance(tracking.logs, vehicle.weeklyEstimate);
  const today = parseDate(todayDate());
  return (
    <View style={[layouts.card, layouts.stack]}>
      <Text style={styles.title}>Suivi et entretiens</Text>
      <Text style={layouts.body}>
        {daily.value == null ? 'Moyenne indisponible. Ajoutez deux relevés datés ou une estimation hebdomadaire.'
          : `${number.format(daily.value)} km/jour${daily.estimated ? ' · Estimation initiale' : ' · Relevés récents'}`}
      </Text>
      {tracking.catalogError && <ErrorView message={tracking.catalogError} onRetry={tracking.retryCatalog} />}
      {Object.entries(tracking.rules).map(([operation, rule]) => {
        const last = tracking.expenses.find((expense) => expense.operation === operation);
        const forecast = predictMaintenance(rule, last, vehicle.currentMileage, daily.value, today);
        const tint = statusColors[forecast.status];
        return (
          <View key={operation} style={styles.operation}>
            <Text style={styles.name}>{operationLabels[operation]} · <Text style={{ color: tint }}>{statusLabels[forecast.status]}</Text></Text>
            <Text style={layouts.body}>
              {vehicle.maintenanceRules?.[operation] ? 'Intervalle personnalisé' : 'Intervalle de démonstration'}
            </Text>
            {last && (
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
  operation: { gap: 4 },
  track: { height: 7, backgroundColor: colors.line, borderRadius: 5, overflow: 'hidden' },
  fill: { height: '100%' },
});
