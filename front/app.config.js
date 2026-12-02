// front/app.config.js
// Configuração dinâmica do Expo (Aula 12 e Aula 15).
// Centraliza identificadores de build, justificativas de permissão e leitura segura
// de variáveis de ambiente (GOOGLE_MAPS_API_KEY) fora do Git.

const { withAndroidManifest } = require('@expo/config-plugins');

// shortcut: libera HTTP em texto claro para API em IP local na rede; remover ao migrar para HTTPS
const withCleartextTraffic = (config) =>
  withAndroidManifest(config, (cfg) => {
    const app = cfg.modResults.manifest.application?.[0];
    if (app) app.$['android:usesCleartextTraffic'] = 'true';
    return cfg;
  });

module.exports = () => ({
  expo: {
    name: 'ClinicHub',
    slug: 'app_clinica',
    owner: 'guiisoaress',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'light',
    newArchEnabled: true,
    splash: {
      image: './assets/splash-icon.png',
      resizeMode: 'contain',
      backgroundColor: '#ffffff',
    },
    ios: {
      supportsTablet: true,
      bundleIdentifier: 'com.clinichub.app',
      buildNumber: '1',
      infoPlist: {
        NSCameraUsageDescription:
          'O ClinicHub usa a câmera para tirar a foto de perfil do paciente e do médico.',
        NSPhotoLibraryUsageDescription:
          'O ClinicHub acessa a galeria para escolher uma foto de perfil.',
        NSFaceIDUsageDescription:
          'O ClinicHub usa a biometria para destrancar sua sessão salva com rapidez.',
        NSLocationWhenInUseUsageDescription:
          'O ClinicHub usa sua localização apenas para calcular a distância até a clínica.',
      },
    },
    android: {
      package: 'com.clinichub.app',
      versionCode: 1,
      adaptiveIcon: {
        foregroundImage: './assets/adaptive-icon.png',
        backgroundColor: '#ffffff',
      },
      edgeToEdgeEnabled: true,
      config: {
        googleMaps: {
          apiKey: process.env.GOOGLE_MAPS_API_KEY || '',
        },
      },
    },
    web: {
      favicon: './assets/favicon.png',
    },
    extra: {
      eas: {
        projectId: '4b47c274-5893-43aa-954e-d2f88ee02689',
      },
    },
    plugins: [
      withCleartextTraffic,
      'expo-font',
      'expo-secure-store',
      'react-native-ble-plx',
      [
        'expo-image-picker',
        {
          cameraPermission: 'O ClinicHub usa a câmera para tirar a foto de perfil no cadastro.',
          photosPermission: 'O ClinicHub acessa a galeria para escolher uma foto de perfil.',
        },
      ],
      [
        'expo-local-authentication',
        {
          faceIDPermission: 'O ClinicHub usa a biometria para destrancar sua sessão salva com rapidez.',
        },
      ],
      [
        'expo-location',
        {
          locationWhenInUsePermission:
            'O ClinicHub usa sua localização apenas para calcular a distância até a clínica.',
        },
      ],
      'expo-status-bar',
    ],
  },
});
