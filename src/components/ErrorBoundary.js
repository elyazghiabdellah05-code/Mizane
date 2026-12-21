import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { spacing, typography } from '../theme/tokens';
import PrimaryButton from './PrimaryButton';

function Fallback({ onRetry }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <Text style={[typography.title, { color: colors.label }]}>Un problème est survenu</Text>
      <Text style={[typography.body, styles.body, { color: colors.secondaryLabel }]}>
        Mizane a rencontré une erreur d’affichage inattendue. Vos données sont conservées.
      </Text>
      <PrimaryButton title="Réessayer" onPress={onRetry} style={styles.button} />
    </View>
  );
}

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
    this.reset = this.reset.bind(this);
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  reset() {
    this.setState({ hasError: false });
  }

  render() {
    if (this.state.hasError) return <Fallback onRetry={this.reset} />;
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  body: { textAlign: 'center', marginTop: spacing.sm },
  button: { marginTop: spacing.lg, alignSelf: 'stretch' },
});
