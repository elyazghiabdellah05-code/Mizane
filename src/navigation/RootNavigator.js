import React from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useQueueSync } from '../hooks/useQueueSync';
import IntroScreen from '../screens/IntroScreen';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import TodayScreen from '../screens/TodayScreen';
import ScanScreen from '../screens/ScanScreen';
import ProductDetailScreen from '../screens/ProductDetailScreen';
import CreateProductScreen from '../screens/CreateProductScreen';
import EditMealScreen from '../screens/EditMealScreen';
import HistoryTabScreen from '../screens/HistoryTabScreen';
import ProfileScreen from '../screens/ProfileScreen';
import ExercisesScreen from '../screens/ExercisesScreen';

const AuthStack = createNativeStackNavigator();
const RootStack = createNativeStackNavigator();
const ScanStack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();

// Écrans de l'onglet Scan : scanner -> fiche produit -> création éventuelle.
function ScanNavigator() {
  return (
    <ScanStack.Navigator screenOptions={{ headerShown: false }}>
      <ScanStack.Screen name="ScanMain" component={ScanScreen} />
      <ScanStack.Screen name="ProductDetail" component={ProductDetailScreen} />
      <ScanStack.Screen name="CreateProduct" component={CreateProductScreen} />
    </ScanStack.Navigator>
  );
}

const TAB_ICONS = {
  Today: 'calendar-outline',
  Scan: 'scan-outline',
  History: 'bar-chart-outline',
  Exercises: 'barbell-outline',
  Profile: 'person-outline',
};

const TAB_LABELS = {
  Today: "Aujourd'hui",
  Scan: 'Scan',
  History: 'Historique',
  Exercises: 'Exercices',
  Profile: 'Profil',
};

function MainTabs() {
  const { colors } = useTheme();
  return (
    <Tabs.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarLabel: TAB_LABELS[route.name],
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.secondaryLabel,
        tabBarStyle: { backgroundColor: colors.background, borderTopColor: colors.hairline },
        tabBarIcon: ({ color, size }) => <Ionicons name={TAB_ICONS[route.name]} size={size} color={color} />,
      })}
    >
      <Tabs.Screen name="Today" component={TodayScreen} />
      <Tabs.Screen name="Scan" component={ScanNavigator} />
      <Tabs.Screen name="History" component={HistoryTabScreen} />
      <Tabs.Screen name="Exercises" component={ExercisesScreen} />
      <Tabs.Screen name="Profile" component={ProfileScreen} />
    </Tabs.Navigator>
  );
}

function SignedInStack() {
  useQueueSync();
  return (
    <RootStack.Navigator screenOptions={{ headerShown: false }}>
      <RootStack.Screen name="Main" component={MainTabs} />
      <RootStack.Screen name="EditMeal" component={EditMealScreen} options={{ presentation: 'modal' }} />
      <RootStack.Screen
        name="Intro"
        component={IntroScreen}
        initialParams={{ replay: true }}
        options={{ presentation: 'modal' }}
      />
    </RootStack.Navigator>
  );
}

export default function RootNavigator() {
  const { colors, isDark } = useTheme();
  const { status, introSeen } = useAuth();

  if (status === 'loading') {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  const base = isDark ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: {
      ...base.colors,
      background: colors.background,
      card: colors.background,
      text: colors.label,
      border: colors.hairline,
      primary: colors.primary,
    },
  };

  return (
    <NavigationContainer theme={navTheme}>
      {status === 'signedOut' ? (
        <AuthStack.Navigator screenOptions={{ headerShown: false }}>
          {!introSeen ? <AuthStack.Screen name="Intro" component={IntroScreen} /> : null}
          <AuthStack.Screen name="Login" component={LoginScreen} />
          <AuthStack.Screen name="Register" component={RegisterScreen} />
        </AuthStack.Navigator>
      ) : (
        <SignedInStack />
      )}
    </NavigationContainer>
  );
}