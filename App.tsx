import React from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import StackNavigator from './src/Navegacion/StackNavigator';

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      {/* La navegacion principal arranca desde aqui */}
      <StackNavigator />
    </GestureHandlerRootView>
  );
}
