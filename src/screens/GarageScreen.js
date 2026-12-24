import { useCallback, useMemo, useState } from 'react';
import { FlatList, RefreshControl, Text, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import Button from '../components/Button';
import Field from '../components/Field';
import { layouts, Screen } from '../components/Screen';
import { EmptyView, ErrorView, LoadingView } from '../components/StateView';
import VehicleCard from '../components/VehicleCard';
import { activeVehicle, loadVehicles } from '../store/vehiclesSlice';
import { colors } from '../theme';
import { normalizeSearch } from '../utils/format';

export default function GarageScreen({ navigation }) {
  const dispatch = useDispatch();
  const { items, loadStatus, loadError, hasLoaded, mutationId } = useSelector((state) => state.vehicles);
  const selectedId = useSelector(activeVehicle)?.id;
  const [search, setSearch] = useState('');

  const filteredVehicles = useMemo(() => {
    const term = normalizeSearch(search);
    if (!term) return items;

    return items.filter((vehicle) => normalizeSearch(`${vehicle.modelLabel} ${vehicle.licensePlate}`).includes(term));
  }, [items, search]);

  const refresh = useCallback(() => dispatch(loadVehicles()), [dispatch]);
  const openVehicle = useCallback((vehicleId) => navigation.navigate('VehicleDetail', { vehicleId }), [navigation]);
  const renderVehicle = useCallback(({ item }) => (
    <VehicleCard vehicle={item} active={item.id === selectedId} onOpen={openVehicle} />
  ), [openVehicle, selectedId]);

  const awaitingFirstLoad = !hasLoaded && items.length === 0 && ['idle', 'loading'].includes(loadStatus);
  return (
    <Screen top>
      <FlatList
        data={filteredVehicles}
        keyExtractor={(vehicle) => vehicle.id}
        renderItem={renderVehicle}
        contentContainerStyle={layouts.list}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={loadStatus === 'loading' && hasLoaded} onRefresh={refresh} tintColor={colors.accent} />}
        ListHeaderComponent={
          <View style={layouts.stack}>
            <Text style={layouts.title}>Garage</Text>
            <Button title="Ajouter un véhicule" icon="add" disabled={awaitingFirstLoad || Boolean(mutationId)}
              onPress={() => navigation.navigate('VehicleForm')} />
            {items.length > 0 && <Field label="Rechercher" placeholder="Modèle ou immatriculation"
              value={search} onChangeText={setSearch} autoCorrect={false} returnKeyType="search" />}
            {loadError && <ErrorView message={loadError} onRetry={refresh} />}
          </View>
        }
        ListEmptyComponent={awaitingFirstLoad ? <LoadingView message="Chargement du garage…" /> : (
          !loadError && <EmptyView icon="car-outline"
            title={items.length ? 'Aucun résultat' : 'Garage vide'}
            message={items.length ? 'Essayez un autre terme.' : 'Ajoutez votre premier véhicule.'} />
        )}
      />
    </Screen>
  );
}
