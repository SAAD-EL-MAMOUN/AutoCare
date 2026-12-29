import { StyleSheet, Text, View } from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { colors } from '../theme';

export default function MetricCard({ icon, label, value, tint = colors.accent }) {
  return (
    <View style={styles.metric}>
      <View style={[styles.ring, { borderColor: tint }]}>
        <MaterialCommunityIcons name={icon} size={22} color={tint} />
      </View>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  metric: { flexBasis: 84, flexGrow: 1, alignItems: 'center', gap: 5 },
  ring: { padding: 8, borderWidth: 2, borderRadius: 24, marginBottom: 3 },
  value: { color: colors.ink, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  label: { color: colors.muted, fontSize: 12, textAlign: 'center' },
});
