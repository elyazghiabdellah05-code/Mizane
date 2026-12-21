import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from './src/context/ThemeContext';
import { AuthProvider } from './src/context/AuthContext';
import { NutritionProvider } from './src/context/NutritionContext';
import ErrorBoundary from './src/components/ErrorBoundary';
import RootNavigator from './src/navigation/RootNavigator';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <NutritionProvider>
          <SafeAreaProvider>
            <ErrorBoundary>
                <RootNavigator />
            </ErrorBoundary>
          </SafeAreaProvider>
        </NutritionProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}