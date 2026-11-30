import React, { useEffect, useRef, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, ActivityIndicator, AppState, StyleSheet } from 'react-native'; 
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LockManager } from '../utils/LockManager';

import { useAuth } from '../context/AuthContext';

import LoginScreen from '../screens/auth/LoginScreen';
import ForgotPasswordScreen from '../screens/auth/ForgotPasswordScreen';
import LockScreen from '../screens/auth/LockScreen';
import DashboardScreen from '../screens/tabs/DashboardScreen';
import AttendanceScreen from '../screens/tabs/AttendanceScreen';
import PayslipsScreen from '../screens/tabs/PayslipsScreen';
import ProfileScreen from '../screens/tabs/ProfileScreen';
import MeterReadingScreen from '../screens/tabs/MeterReadingScreen';
import TeamApprovalsScreen from '../screens/tabs/TeamApprovalsScreen';
import FleetScreen from '../screens/tabs/FleetScreen';
import NoticeBoardScreen from '../screens/tabs/NoticeBoardScreen';
import CalendarScreen from '../screens/tabs/CalendarScreen';

import LeaveMenuScreen from '../screens/leave/LeaveMenuScreen';
import ApplyLeaveScreen from '../screens/leave/ApplyLeaveScreen';
import ShortLeaveScreen from '../screens/leave/ShortLeaveScreen';
import LeaveSummaryScreen from '../screens/leave/LeaveSummaryScreen';
import LeaveCalendarScreen from '../screens/leave/LeaveCalendarScreen';
import CancelLeaveScreen from '../screens/leave/CancelLeaveScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function DashboardStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="DashboardHome" component={DashboardScreen} />
      <Stack.Screen name="MeterReading" component={MeterReadingScreen} />
      <Stack.Screen name="TeamApprovals" component={TeamApprovalsScreen} />
      <Stack.Screen name="Fleet" component={FleetScreen} />
      <Stack.Screen name="NoticeBoard" component={NoticeBoardScreen} />
      <Stack.Screen name="Calendar" component={CalendarScreen} />
    </Stack.Navigator>
  );
}

function LeaveStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="LeaveMenu" component={LeaveMenuScreen} />
      <Stack.Screen name="ApplyLeave" component={ApplyLeaveScreen} />
      <Stack.Screen name="ShortLeave" component={ShortLeaveScreen} />
      <Stack.Screen name="LeaveSummary" component={LeaveSummaryScreen} />
      <Stack.Screen name="LeaveCalendar" component={LeaveCalendarScreen} />
      <Stack.Screen name="CancelLeave" component={CancelLeaveScreen} />
    </Stack.Navigator>
  );
}

function TabNavigator() {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: '#005b9f',
        tabBarInactiveTintColor: '#94a3b8',
        tabBarStyle: {
          paddingBottom: insets.bottom > 0 ? insets.bottom : 10,
          height: 60 + (insets.bottom > 0 ? insets.bottom : 10),
          backgroundColor: '#ffffff',
          borderTopWidth: 1,
          borderTopColor: '#e2e8f0',
        },
        tabBarIcon: ({ color, size }) => {
          let iconName: any = 'home';
          if (route.name === 'Dashboard') iconName = 'home';
          else if (route.name === 'Attendance') iconName = 'finger-print';
          else if (route.name === 'Leave') iconName = 'calendar';
          else if (route.name === 'Payslips') iconName = 'document-text';
          else if (route.name === 'Profile') iconName = 'person';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardStack} />
      <Tab.Screen name="Attendance" component={AttendanceScreen} />
      <Tab.Screen name="Leave" component={LeaveStack} />
      <Tab.Screen name="Payslips" component={PayslipsScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

function AuthNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
    </Stack.Navigator>
  );
}

export default function RootNavigator() {
  const { token, isLoading, signOut } = useAuth();
  const [isLocked, setIsLocked] = useState(false);
  const appState = useRef(AppState.currentState);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextAppState => {
      if (appState.current?.match(/inactive|background/) && nextAppState === 'active') {
        if (token && !LockManager.isLockBypassed()) {
          setIsLocked(true);
        }
      }
      appState.current = nextAppState;
    });
    return () => subscription.remove();
  }, [token]);

  useEffect(() => {
    if (!token) {
      setIsLocked(false);
      LockManager.setBypassLock(false);
    }
  }, [token]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#ffffff' }}>
        <ActivityIndicator size="large" color="#005b9f" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <NavigationContainer>
        {token ? <TabNavigator /> : <AuthNavigator />}
      </NavigationContainer>

      {isLocked && token && (
        <View style={[StyleSheet.absoluteFill, { zIndex: 999, backgroundColor: '#0f172a' }]}>
          <LockScreen
            onUnlock={() => {
              LockManager.setBypassLock(true, 3000);
              setIsLocked(false);
            }}
            onSignOut={async () => {
              setIsLocked(false);
              LockManager.setBypassLock(false);
              await signOut();
            }}
          />
        </View>
      )}
    </View>
  );
}