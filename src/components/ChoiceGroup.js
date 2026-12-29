import { Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { colors } from '../theme';

export default function ChoiceGroup({ label, options, icons, value, onChange, disabled }) {
  return (
    <View style={styles.group}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.choices}>
        {Object.entries(options).map(([id, name]) => (
          <Pressable key={id} accessibilityRole="radio" accessibilityState={{ checked: id === value, disabled }}
            disabled={disabled} onPress={() => onChange(id)} style={[styles.choice, id === value && styles.selected]}>
            {icons && <View style={styles.icon}>
              <MaterialCommunityIcons name={icons[id]} size={32} color={colors.accent} />
            </View>}
            {icons && id === value && <MaterialCommunityIcons name="check-circle" size={19} color={colors.accent} style={styles.check} />}
            <Text style={[styles.text, id === value && styles.checked]}>{name}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: 8 },
  label: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { flexBasis: 136, flexGrow: 1, minHeight: 48, padding: 8, justifyContent: 'center',
    borderWidth: 1, borderColor: colors.line, borderRadius: 10, backgroundColor: colors.surface },
  icon: { padding: 9, alignSelf: 'center', backgroundColor: colors.raised, borderRadius: 12, marginVertical: 8 },
  check: { position: 'absolute', right: 6, top: 6 },
  selected: { backgroundColor: colors.accentSoft, borderColor: colors.accent },
  text: { fontSize: 14, color: colors.ink, textAlign: 'center' },
  checked: { color: colors.accent, fontWeight: '700' },
});
