import AuthForm from '../components/AuthForm';

export default function RegisterScreen({ navigation }) {
  return <AuthForm registration onSwitch={() => navigation.goBack()} />;
}
