// Web : Chart.js via react-chartjs-2. Metro choisit ce fichier uniquement pour le web.
import React from 'react';
import { View } from 'react-native';
import { Chart } from 'react-chartjs-2';
import { Chart as ChartJS, registerables } from 'chart.js';
import ChartTable from './ChartTable';

ChartJS.register(...registerables);

// Masque dans l'infobulle les séries sans valeur ce jour-là.
ChartJS.defaults.plugins.tooltip.filter = (item) => item.raw != null;

export default class ChartCanvas extends React.Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    const { config, height = 220, accessibilityLabel } = this.props;
    if (this.state.failed) return <ChartTable config={config} />;
    return (
      <View style={{ height, width: '100%' }}>
        <Chart type={config.type} data={config.data} options={config.options} aria-label={accessibilityLabel} role="img" />
      </View>
    );
  }
}
