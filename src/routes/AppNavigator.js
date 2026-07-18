import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSelector, useDispatch } from 'react-redux';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  selectCurrentUser,
  selectIsAuthenticated,
  restoreSession,
} from '@store/slices/authSlice';

import LoginScreen from '@screens/auth/LoginScreen';
import AdminDashboard from '@screens/dashboard/AdminDashboard';
import LinemanDashboard from '@screens/dashboard/LinemanDashboard';
import { LoadingSpinner } from '@components/common';

const Stack = createNativeStackNavigator();

const getRoleId = user =>
  String(
    user?.role_id ?? user?.roleId ?? user?.role ?? user?.user_role_id ?? '',
  ).trim();

const RoleDashboard = () => {
  const user = useSelector(selectCurrentUser);
  return getRoleId(user) === '2' ? <AdminDashboard /> : <LinemanDashboard />;
};

const AppNavigator = () => {
  const dispatch = useDispatch();
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const [isLoading, setIsLoading] = React.useState(true);

  useEffect(() => {
    const restoreUserSession = async () => {
      try {
        const userJson = await AsyncStorage.getItem('user');
        const company = await AsyncStorage.getItem('company');

        if (userJson) {
          const user = JSON.parse(userJson);
          dispatch(restoreSession({ user, company }));
        }
      } catch (error) {
      } finally {
        setIsLoading(false);
      }
    };

    restoreUserSession();
  }, [dispatch]);

  if (isLoading) {
    return <LoadingSpinner />;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!isAuthenticated ? (
          <Stack.Screen name="Login" component={LoginScreen} />
        ) : (
          <Stack.Screen name="Dashboard" component={RoleDashboard} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
