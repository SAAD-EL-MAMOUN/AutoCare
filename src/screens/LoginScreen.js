import AuthForm from '../components/AuthForm';

export default function LoginScreen({ navigation }) {
  return <AuthForm onSwitch={() => navigation.navigate('Register')} />;
}
