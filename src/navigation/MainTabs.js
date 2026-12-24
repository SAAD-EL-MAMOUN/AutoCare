import Ionicons from '@expo/vector-icons/Ionicons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import GarageScreen from '../screens/GarageScreen';
import HomeScreen from '../screens/HomeScreen';
import ProfileScreen from '../screens/ProfileScreen';
import StatisticsScreen from '../screens/StatisticsScreen';
import { colors } from '../theme';

const Tab = createBottomTabNavigator();
const icons = {
  Home: ['home', 'home-outline'],
  Garage: ['car-sport', 'car-sport-outline'],
  Statistics: ['bar-chart', 'bar-chart-outline'],
  Profile: ['person-circle', 'person-circle-outline'],
};

export default function MainTabs() {
  return (
    <Tab.Navigator
      initialRouteName="Home"
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.line },
        tabBarLabelStyle: { fontWeight: '700', fontSize: 12 },
        tabBarLabelPosition: 'below-icon',
        tabBarIcon: ({ focused, color, size }) => (
          <Ionicons name={icons[route.name][focused ? 0 : 1]} size={size} color={color} />
        ),
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: 'Accueil' }} />
      <Tab.Screen name="Garage" component={GarageScreen} options={{ title: 'Garage' }} />
      <Tab.Screen name="Statistics" component={StatisticsScreen} options={{ title: 'Statistiques' }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profil' }} />
    </Tab.Navigator>
  );
}
