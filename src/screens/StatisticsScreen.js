import { Text } from 'react-native';
import { layouts, ScrollScreen } from '../components/Screen';
import { EmptyView } from '../components/StateView';

export default function StatisticsScreen() {
  return (
    <ScrollScreen top>
      <Text style={layouts.title}>Statistiques</Text>
      <EmptyView icon="bar-chart-outline" title="Suivi des dépenses" message="Cette fonctionnalité sera disponible prochainement." />
    </ScrollScreen>
  );
}
