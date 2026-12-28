import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

export default function ChoiceGroup({ label, options, value, onChange, disabled }) {
  return (
    <View style={styles.group}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.choices}>
        {Object.entries(options).map(([id, name]) => (
          <Pressable key={id} accessibilityRole="radio" accessibilityState={{ checked: id === value, disabled }}
            disabled={disabled} onPress={() => onChange(id)} style={[styles.choice, id === value && styles.selected]}>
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
  selected: { backgroundColor: colors.accentSoft, borderColor: colors.accent },
  text: { fontSize: 14, color: colors.ink, textAlign: 'center' },
  checked: { color: colors.accent, fontWeight: '700' },
});
