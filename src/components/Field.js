import { StyleSheet, Text, TextInput, View } from 'react-native';
import { colors } from '../theme';

export default function Field({ label, error, ...inputProps }) {
  return (
    <View style={styles.group}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.muted}
        selectionColor={colors.accent}
        keyboardAppearance="dark"
        {...inputProps}
        style={[styles.input, error && styles.invalid]}
      />
      {error ? <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: 6 },
  label: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  input: {
    minHeight: 49,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.raised,
    color: colors.ink,
    fontSize: 16,
  },
  invalid: { borderColor: colors.danger },
  error: { color: colors.danger, fontSize: 13 },
});
