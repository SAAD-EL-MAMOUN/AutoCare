import { useEffect, useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useDispatch, useSelector } from 'react-redux';
import { loadCatalog } from '../store/catalogSlice';
import { colors } from '../theme';
import { normalizeSearch } from '../utils/format';
import Button from './Button';
import Field from './Field';
import { layouts, Screen } from './Screen';
import { EmptyView, ErrorView, LoadingView } from './StateView';

export default function ModelPicker({ onSelect, onClose }) {
  const dispatch = useDispatch();
  const { items, status, error } = useSelector((state) => state.catalog);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (status === 'idle') dispatch(loadCatalog());
  }, [dispatch, status]);

  const results = useMemo(() => {
    const term = normalizeSearch(search);
    return term ? items.filter((model) => normalizeSearch(model.label).includes(term)) : items;
  }, [items, search]);

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <Screen top bottom>
        <FlatList
          data={results}
          contentContainerStyle={layouts.list}
          keyboardShouldPersistTaps="handled"
          keyExtractor={(model) => model.id}
          ListHeaderComponent={
            <View style={layouts.stack}>
              <Text style={layouts.title}>Catalogue</Text>
              <Field label="Rechercher un modèle" placeholder="Ex. Renault Mégane" value={search}
                onChangeText={setSearch} autoCorrect={false} />
            </View>
          }
          ListEmptyComponent={
            ['idle', 'loading'].includes(status) ? <LoadingView message="Chargement du catalogue…" /> :
              error ? <ErrorView message={error} onRetry={() => dispatch(loadCatalog())} /> :
                <EmptyView icon="car-outline" title={items.length ? 'Aucun résultat' : 'Catalogue vide'}
                  message={items.length ? 'Essayez un autre nom de modèle.' : 'Vous pouvez saisir votre modèle dans le formulaire.'} />
          }
          renderItem={({ item }) => (
            <Pressable accessibilityRole="button" onPress={() => onSelect(item)}
              style={({ pressed }) => [layouts.card, styles.row, pressed && styles.pressed]}>
              <Text style={styles.name}>{item.label}</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.accent} />
            </Pressable>
          )}
          ListFooterComponent={<Button title="Fermer le catalogue" variant="secondary" onPress={onClose} />}
        />
      </Screen>
    </Modal>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  name: { color: colors.ink, fontSize: 16, fontWeight: '700', flexShrink: 1 },
  pressed: { opacity: 0.65 },
});
