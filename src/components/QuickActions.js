import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { colors } from '../theme';

const actions = [
  { mode: 'mileage', icon: 'speedometer-outline', label: 'Relevé' },
  { mode: 'fuel', icon: 'water-outline', label: 'Plein' },
  { mode: 'maintenance', icon: 'construct-outline', label: 'Entretien' },
];

export default function QuickActions({ vehicleId }) {
  const navigation = useNavigation();
  return (
    <View style={styles.actions}>
      {actions.map(({ mode, icon, label }) => (
        <Pressable key={mode} accessibilityRole="button" accessibilityLabel={'Ajouter un ' + label.toLowerCase()}
          onPress={() => navigation.navigate('TrackingForm', { vehicleId, mode })}
          style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
          <Ionicons name={icon} size={23} color={colors.accent} />
          <Text style={styles.label}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  action: { flexGrow: 1, flexBasis: 84, paddingVertical: 13, gap: 6, alignItems: 'center',
    borderRadius: 12, backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1 },
  label: { color: colors.ink, fontWeight: '600', textAlign: 'center', fontSize: 14 },
  pressed: { backgroundColor: colors.accentSoft },
});
