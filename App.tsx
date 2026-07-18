import React, { useEffect } from 'react';
import { StatusBar, LogBox } from 'react-native';

LogBox.ignoreLogs(['InteractionManager has been deprecated']);
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';
import Toast from 'react-native-toast-message';
import BootSplash from 'react-native-bootsplash';
import store from './src/store';
import AppNavigator from './src/routes/AppNavigator';

import { ThemeProvider } from './src/config/ThemeContext';
import { useTheme } from './src/config/useTheme';

const AppContent = () => {
  const { theme } = useTheme();

  useEffect(() => {
    const init = async () => {
      await BootSplash.hide({ fade: true });
    };

    init();
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar
        barStyle="light-content"
        backgroundColor={theme.colors.primary}
      />
      <AppNavigator />
      <Toast />
    </SafeAreaProvider>
  );
};

const App = () => {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Provider store={store}>
        <ThemeProvider>
          <AppContent />
        </ThemeProvider>
      </Provider>
    </GestureHandlerRootView>
  );
};

export default App;
