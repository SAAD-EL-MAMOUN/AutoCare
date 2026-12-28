import { useRef, useState } from 'react';
import { Keyboard, Text, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import Button from '../components/Button';
import Field from '../components/Field';
import ModelPicker from '../components/ModelPicker';
import { layouts, ScrollScreen } from '../components/Screen';
import { EmptyView, ErrorView } from '../components/StateView';
import { reserveVehicleId, saveVehicle } from '../store/vehiclesSlice';
import { validateVehicle } from '../utils/validation';

export default function VehicleFormScreen({ navigation, route }) {
  const vehicleId = route.params?.vehicleId;
  const editing = Boolean(vehicleId);
  const existing = useSelector((state) => state.vehicles.items.find((vehicle) => vehicle.id === vehicleId));
  const busy = useSelector((state) => Boolean(state.vehicles.mutationId) || state.vehicles.loadStatus === 'loading');
  const dispatch = useDispatch();
  const newId = useRef(null);
  const [form, setForm] = useState(() => ({
    modelId: existing?.modelId ?? null,
    modelLabel: existing?.modelLabel ?? '',
    licensePlate: existing?.licensePlate ?? '',
    manufacturingYear: existing ? String(existing.manufacturingYear) : '',
    currentMileage: existing ? String(existing.currentMileage) : '',
  }));
  const [showPicker, setShowPicker] = useState(false);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [pending, setPending] = useState(false);

  function updateField(name, value) {
    setForm((previous) => ({
      ...previous,
      [name]: value,
      modelId: name === 'modelLabel' ? null : previous.modelId,
    }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
  }

  function chooseModel(model) {
    setForm((previous) => ({ ...previous, modelId: model.id, modelLabel: model.label }));
    setErrors((previous) => ({ ...previous, modelLabel: undefined }));
    setShowPicker(false);
  }

  async function submit() {
    if (pending || busy) return;
    const validation = validateVehicle(form);
    setErrors(validation.errors);
    setError(null);
    if (Object.keys(validation.errors).length) return;

    Keyboard.dismiss();
    setPending(true);
    try {
      if (!editing && !newId.current) newId.current = reserveVehicleId();
      const vehicle = validation.vehicle;
      if (editing) delete vehicle.currentMileage;
      await dispatch(saveVehicle({ id: vehicleId ?? newId.current, editing, vehicle })).unwrap();
      navigation.goBack();
    } catch (failure) {
      setError(typeof failure === 'string' ? failure : 'Le véhicule n’a pas pu être enregistré. Réessayez.');
    } finally {
      setPending(false);
    }
  }

  if (editing && !existing) {
    return (
      <ScrollScreen bottom>
        <EmptyView icon="car-outline" title="Véhicule introuvable" />
        <Button title="Retour" variant="secondary" onPress={() => navigation.goBack()} />
      </ScrollScreen>
    );
  }

  return (
    <ScrollScreen bottom>
      <View style={layouts.stack}>
        <Field label="Modèle" value={form.modelLabel} onChangeText={(value) => updateField('modelLabel', value)}
          placeholder="Ex. Dacia Logan" error={errors.modelLabel} maxLength={80} editable={!pending} />
        <Button title="Choisir dans le catalogue" variant="secondary" icon="list-outline"
          disabled={pending} onPress={() => { Keyboard.dismiss(); setShowPicker(true); }} />
        <Field label="Immatriculation" value={form.licensePlate} onChangeText={(value) => updateField('licensePlate', value)}
          autoCapitalize="characters" autoCorrect={false} error={errors.licensePlate} maxLength={24} editable={!pending} />
        <Field label="Année de fabrication" value={form.manufacturingYear} error={errors.manufacturingYear}
          onChangeText={(value) => updateField('manufacturingYear', value)} keyboardType="number-pad"
          maxLength={4} editable={!pending} />
        <Field label="Kilométrage actuel (km)" value={form.currentMileage} error={errors.currentMileage}
          onChangeText={(value) => updateField('currentMileage', value)} keyboardType="number-pad"
          maxLength={16} editable={!pending && !editing} />
        {editing && <Text style={layouts.body}>Pour modifier le compteur, ajoutez un relevé depuis la fiche du véhicule.</Text>}
      </View>
      {error && <ErrorView message={error} />}
      <Button title="Enregistrer le véhicule" icon="checkmark" onPress={submit} busy={pending} disabled={busy} />
      {showPicker && <ModelPicker onSelect={chooseModel} onClose={() => setShowPicker(false)} />}
    </ScrollScreen>
  );
}
