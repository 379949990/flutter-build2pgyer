import type { Build2PgyerConfig } from '../types/config.js';

/**
 * Hard-coded defaults used when no build2pgyer.json is found.
 */
export const DEFAULT_CONFIG: Build2PgyerConfig = {
  version: '1',
  environments: {
    dev: {
      env_file: 'env/dev.json',
      android_target: 'apk',
      ios_export_method: 'ad-hoc',
      required_fields: [],
    },
    prod: {
      env_file: 'env/prod.json',
      android_target: 'appbundle',
      ios_export_method: 'app-store',
      required_fields: ['API_BASE_URL'],
    },
  },
  flutter: {
    use_fvm: 'auto',
  },
  pgyer: {
    api_key: '',
    install_type: 2,
    password: '',
  },
  logging: {
    level: 'info',
  },
};

/**
 * Template written by `build2pgyer init`.
 * Contains comments as hints for the user.
 */
export const CONFIG_TEMPLATE = JSON.stringify(
  {
    $schema: 'https://unpkg.com/flutter-build2pgyer/schema.json',
    version: '1',
    environments: {
      dev: {
        env_file: 'env/dev.json',
        android_target: 'apk',
        ios_export_method: 'ad-hoc',
      },
      prod: {
        env_file: 'env/prod.json',
        android_target: 'appbundle',
        ios_export_method: 'app-store',
        required_fields: ['API_BASE_URL'],
      },
    },
    flutter: {
      use_fvm: 'auto',
    },
    pgyer: {
      api_key: '${PGYER_API_KEY}',
      install_type: 2,
      password: '',
    },
    logging: {
      level: 'info',
    },
  },
  null,
  2,
);
