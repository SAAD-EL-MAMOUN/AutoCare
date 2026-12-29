import { useRef, useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { colors } from '../theme';
import Button from '../components/Button';
import { operationIcons } from '../components/ActivityCard';
import ChoiceGroup from '../components/ChoiceGroup';
import Field from '../components/Field';
import { layouts, ScrollScreen } from '../components/Screen';
import { EmptyView, ErrorView } from '../components/StateView';
import { reserveFuelId, saveTracking } from '../store/trackingSlice';
import { operationLabels, parseDate, todayDate } from '../utils/maintenance';

export const trackingTitles = { mileage: 'Nouveau relevé', maintenance: 'Entretien effectué', fuel: 'Nouveau plein', settings: 'Paramètres du suivi' };
const operations = Object.keys(operationLabels);
const integer = (value, max) => /^\d+$/.test(value.trim()) && Number.isSafeInteger(Number(value)) && Number(value) <= max;

export default function TrackingFormScreen({ navigation, route }) {
  const { vehicleId, mode } = route.params ?? {};
  const vehicle = useSelector((state) => state.vehicles.items.find((item) => item.id === vehicleId));
  const dispatch = useDispatch();
  const [date, setDate] = useState(todayDate);
  const [mileage, setMileage] = useState(String(vehicle?.currentMileage ?? ''));
  const [cost, setCost] = useState('');
  const [liters, setLiters] = useState('');
  const [fullTank, setFullTank] = useState(false);
  const fuelId = useRef(null);
  const [operation, setOperation] = useState(operations[0]);
  const [weekly, setWeekly] = useState(String(vehicle?.weeklyEstimate ?? ''));
  const [km, setKm] = useState(String(vehicle?.maintenanceRules?.[operations[0]]?.intervalKm ?? ''));
  const [months, setMonths] = useState(String(vehicle?.maintenanceRules?.[operations[0]]?.intervalMonths ?? ''));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(null);
  const settings = mode === 'settings';
  const maintenance = mode === 'maintenance';
  const fuel = mode === 'fuel';

  function changeOperation(value) {
    setOperation(value);
    const rule = vehicle.maintenanceRules?.[value];
    setKm(String(rule?.intervalKm ?? ''));
    setMonths(String(rule?.intervalMonths ?? ''));
  }

  function validatedValues() {
    if (settings) {
      if (weekly.trim() && !integer(weekly, 999999)) throw new Error('Saisissez une estimation entière en km, ou laissez le champ vide.');
      if ((km.trim() && (!integer(km, 999999) || Number(km) < 1))
        || (months.trim() && (!integer(months, 1200) || Number(months) < 1))) {
        throw new Error('Saisissez un intervalle entier supérieur à zéro en km ou en mois.');
      }
      const intervalKm = km.trim() ? Number(km) : null;
      const intervalMonths = months.trim() ? Number(months) : null;
      return { weeklyEstimate: weekly.trim() ? Number(weekly) : null, operation,
        rule: intervalKm || intervalMonths ? { intervalKm, intervalMonths } : null };
    }
    const parsed = parseDate(date.trim());
    if (parsed == null || date.trim() < '1886-01-01' || parsed > parseDate(todayDate())) {
      throw new Error('Saisissez une date valide au format AAAA-MM-JJ, au plus tard aujourd’hui.');
    }
    if (!integer(mileage, Number.MAX_SAFE_INTEGER)) throw new Error('Saisissez un kilométrage entier positif ou nul.');
    if (!maintenance && !fuel) return { date: parsed, mileage: Number(mileage) };
    const price = cost.trim().replace(',', '.');
    if (!/^\d+(\.\d{1,2})?$/.test(price) || Number(price) > 999999.99) {
      throw new Error('Saisissez un montant en DH avec deux décimales au maximum.');
    }
    const values = { date: parsed, mileage: Number(mileage), cost: Number(price) };
    if (maintenance) return { ...values, operation };
    const volume = liters.trim().replace(',', '.');
    if (!/^\d+(\.\d{1,3})?$/.test(volume) || Number(volume) <= 0 || Number(volume) > 10000) {
      throw new Error('Saisissez un volume positif en litres, avec trois décimales au maximum.');
    }
    return { ...values, liters: Number(volume), fullTank };
  }

  async function submit() {
    if (pending) return;
    setError(null);
    try {
      const values = validatedValues();
      if (fuel) {
        fuelId.current ??= reserveFuelId();
        values.expenseId = fuelId.current;
      }
      setPending(true);
      await dispatch(saveTracking({ id: vehicleId, mode, values })).unwrap();
      navigation.goBack();
    } catch (failure) {
      setError(typeof failure === 'string' ? failure : failure.message);
    } finally {
      setPending(false);
    }
  }

  if (!vehicle || !trackingTitles[mode]) return <ScrollScreen bottom><EmptyView title="Véhicule introuvable" /></ScrollScreen>;
  return (
    <ScrollScreen bottom>
      <Text style={layouts.section}>{vehicle.modelLabel} · {vehicle.licensePlate}</Text>
      {fuel && <Text style={layouts.body}>Ce plein met aussi à jour le compteur du véhicule.</Text>}
      {(settings || maintenance) && <ChoiceGroup label="Type d’entretien" icons={operationIcons} options={operationLabels}
        value={operation} onChange={changeOperation} disabled={pending} />}
      {settings ? <Field label="Estimation hebdomadaire (km)" value={weekly} onChangeText={setWeekly}
        keyboardType="number-pad" editable={!pending} placeholder="Facultatif" /> : <>
        <Field label="Date (AAAA-MM-JJ)" value={date} onChangeText={setDate} editable={!pending} maxLength={10} />
        <Field label="Kilométrage (km)" value={mileage} onChangeText={setMileage} keyboardType="number-pad"
          editable={!pending} maxLength={16} />
      </>}
      {(maintenance || fuel) && <Field label="Coût (DH)" value={cost} onChangeText={setCost} keyboardType="decimal-pad" editable={!pending} />}
      {fuel && <>
        <Field label="Volume (L)" value={liters} onChangeText={setLiters} keyboardType="decimal-pad" editable={!pending} />
        <View style={[layouts.card, layouts.row]}>
          <Text style={layouts.body}>Réservoir complètement rempli</Text>
          <Switch trackColor={{ false: colors.line, true: colors.accent }} accessibilityLabel="Réservoir complètement rempli" value={fullTank} onValueChange={setFullTank} disabled={pending} />
        </View>
      </>}
      {settings && <>
        <Text style={layouts.body}>Enregistrez l’intervalle de l’opération sélectionnée. Laissez les deux champs vides pour revenir à sa règle de démonstration, si elle existe.</Text>
        <Field label="Intervalle (km)" value={km} onChangeText={setKm} keyboardType="number-pad" editable={!pending} />
        <Field label="Intervalle (mois)" value={months} onChangeText={setMonths} keyboardType="number-pad" editable={!pending} />
      </>}
      {error && <ErrorView message={error} />}
      <Button title="Enregistrer" icon="checkmark" busy={pending} onPress={submit} />
    </ScrollScreen>
  );
}
