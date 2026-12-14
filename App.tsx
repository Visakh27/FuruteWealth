import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  CalendarClock,
  Home,
  LayoutGrid,
  ShieldCheck,
  Target,
} from 'lucide-react-native';
import React from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BiometricLockGate } from './src/components/BiometricLockGate';
import { WealthProvider } from './src/context/WealthContext';
import type { MainTabParamList, RootStackParamList } from './src/navigation/types';
import AssumptionsScreen from './src/screens/AssumptionsScreen';
import CashFlowScreen from './src/screens/CashFlowScreen';
import ChecklistScreen from './src/screens/ChecklistScreen';
import DebtsScreen from './src/screens/DebtsScreen';
import GoalsScreen from './src/screens/GoalsScreen';
import HomeScreen from './src/screens/HomeScreen';
import InvestmentsScreen from './src/screens/InvestmentsScreen';
import MoreScreen from './src/screens/MoreScreen';
import RetireScreen from './src/screens/RetireScreen';
import VaultScreen from './src/screens/VaultScreen';
import { COLORS } from './src/theme/colors';

const Tab = createBottomTabNavigator<MainTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: COLORS.navy,
        tabBarInactiveTintColor: COLORS.textLight,
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: COLORS.border,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        headerStyle: { backgroundColor: COLORS.navy },
        headerTintColor: '#FFFFFF',
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          title: 'Home',
          headerTitle: 'FutureWealth Command',
          tabBarIcon: ({ color, size }) => <Home color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="CashFlow"
        component={CashFlowScreen}
        options={{
          title: 'Cash-Flow',
          headerTitle: 'Monthly Tracker (2027-32)',
          tabBarIcon: ({ color, size }) => <CalendarClock color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Goals"
        component={GoalsScreen}
        options={{
          title: 'Goals',
          headerTitle: 'Car & Kerala House',
          tabBarIcon: ({ color, size }) => <Target color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Retire"
        component={RetireScreen}
        options={{
          title: 'Retire',
          headerTitle: 'Retire-at-54 Engine',
          tabBarIcon: ({ color, size }) => <ShieldCheck color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="More"
        component={MoreScreen}
        options={{
          title: 'More',
          headerTitle: 'Checklist, Vault & Settings',
          tabBarIcon: ({ color, size }) => <LayoutGrid color={color} size={size} />,
        }}
      />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <WealthProvider>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.navy} />
        <BiometricLockGate>
          <NavigationContainer>
            <Stack.Navigator
              screenOptions={{
                headerStyle: { backgroundColor: COLORS.navy },
                headerTintColor: '#FFFFFF',
                headerTitleStyle: { fontWeight: '700' },
              }}
            >
              <Stack.Screen
                name="MainTabs"
                component={MainTabs}
                options={{ headerShown: false }}
              />
              <Stack.Screen
                name="Debts"
                component={DebtsScreen}
                options={{ title: 'Debt & Loan Foreclosure' }}
              />
              <Stack.Screen
                name="Checklist"
                component={ChecklistScreen}
                options={{ title: 'Master Action Checklist' }}
              />
              <Stack.Screen
                name="Investments"
                component={InvestmentsScreen}
                options={{ title: 'Investments & Glide Path' }}
              />
              <Stack.Screen
                name="Assumptions"
                component={AssumptionsScreen}
                options={{ title: 'Assumptions & Key Levers' }}
              />
              <Stack.Screen
                name="Vault"
                component={VaultScreen}
                options={{ title: 'Data Vault & Annual Review' }}
              />
            </Stack.Navigator>
          </NavigationContainer>
        </BiometricLockGate>
      </WealthProvider>
    </SafeAreaProvider>
  );
}
