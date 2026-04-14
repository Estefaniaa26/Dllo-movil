import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SQLiteProvider } from 'expo-sqlite';
import StackNavigator from './src/Navegacion/StackNavigator';
import { initDatabase } from './src/Contexto/database';

type BoundaryProps = {
  children: React.ReactNode;
};

type BoundaryState = {
  errorMessage: string;
};

class AppErrorBoundary extends React.Component<BoundaryProps, BoundaryState> {
  constructor(props: BoundaryProps) {
    super(props);
    this.state = { errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return {
      errorMessage: error.message || 'Ocurrio un error inesperado al cargar la aplicacion.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Error de render en la aplicacion', error);
  }

  render() {
    if (this.state.errorMessage) {
      return (
        <View style={styles.errorContainer}>
          <Text style={styles.errorTitle}>La app no pudo cargarse</Text>
          <Text style={styles.errorText}>{this.state.errorMessage}</Text>
        </View>
      );
    }

    return this.props.children;
  }
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AppErrorBoundary>
        <SQLiteProvider
          databaseName="mi_tienda.db"
          onInit={initDatabase}
          useSuspense={Platform.OS !== 'web'}
        >
          <StackNavigator />
        </SQLiteProvider>
      </AppErrorBoundary>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#fff7fb',
  },
  loadingTitle: {
    color: '#7869a4',
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#fff7fb',
  },
  errorTitle: {
    color: '#7869a4',
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 10,
    textAlign: 'center',
  },
  errorText: {
    color: '#8b7d99',
    textAlign: 'center',
    lineHeight: 22,
  },
});
