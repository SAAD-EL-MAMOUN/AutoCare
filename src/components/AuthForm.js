import { useState } from 'react';
import { Keyboard, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { register, signIn } from '../services/auth';
import { errorMessage } from '../services/errors';
import { validateCredentials } from '../utils/validation';
import { colors } from '../theme';
import Button from './Button';
import Field from './Field';
import { layouts, ScrollScreen } from './Screen';
import { ErrorView } from './StateView';

export default function AuthForm({ registration = false, onSwitch }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [pending, setPending] = useState(false);

  async function submit() {
    if (pending) return;
    const fieldErrors = validateCredentials(email, password, registration);
    if (registration && (!confirmation || confirmation !== password)) {
      fieldErrors.confirmation = 'Les deux mots de passe doivent correspondre.';
    }
    setErrors(fieldErrors);
    setError(null);
    if (Object.keys(fieldErrors).length) return;

    Keyboard.dismiss();
    setPending(true);
    try {
      await (registration ? register(email, password) : signIn(email, password));
    } catch (failure) {
      const fallback = registration ? 'Impossible de créer le compte.' : 'Impossible de se connecter.';
      setError(errorMessage(failure, `${fallback} Réessayez.`));
    } finally {
      setPending(false);
    }
  }

  return (
    <ScrollScreen top={!registration} bottom contentStyle={styles.page}>
      {registration ? null : (
        <View style={styles.brand}>
          <View style={styles.mark}><Ionicons name="car-sport-outline" size={24} color={colors.onAccent} /></View>
          <Text style={styles.brandName}>AutoCare</Text>
        </View>
      )}
      <View style={styles.heading}>
        <Text style={layouts.title}>{registration ? 'Créer un compte' : 'Connexion'}</Text>
        {!registration && <Text style={layouts.body}>Retrouvez les véhicules de votre garage.</Text>}
      </View>
      <View style={layouts.stack}>
        <Field label="Adresse e-mail" value={email} onChangeText={setEmail} error={errors.email}
          editable={!pending} autoCapitalize="none" autoCorrect={false} autoComplete="email" keyboardType="email-address" />
        <Field label="Mot de passe" value={password} onChangeText={setPassword} error={errors.password}
          editable={!pending} autoCapitalize="none" autoComplete={registration ? 'new-password' : 'current-password'} secureTextEntry />
        {registration && (
          <Field label="Confirmer le mot de passe" value={confirmation} onChangeText={setConfirmation}
            editable={!pending} error={errors.confirmation} autoCapitalize="none" autoComplete="new-password" secureTextEntry />
        )}
        {error && <ErrorView message={error} />}
        <Button title={registration ? 'Créer mon compte' : 'Se connecter'} icon="arrow-forward" onPress={submit} busy={pending} />
        <Button title={registration ? 'J’ai déjà un compte' : 'Créer un compte'} variant="secondary" onPress={onSwitch} disabled={pending} />
      </View>
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  page: { justifyContent: 'center', gap: 24, maxWidth: 460 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mark: { backgroundColor: colors.accent, borderRadius: 12, padding: 9 },
  brandName: { color: colors.ink, fontSize: 23, fontWeight: '800' },
  heading: { gap: 4 },
});
