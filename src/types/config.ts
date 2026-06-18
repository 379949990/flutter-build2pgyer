export interface BuildOptions {
  flavor: 'dev' | 'prod';
  target: 'all' | 'apk' | 'appbundle' | 'ipa';
  upload: boolean;
  splitPerAbi: boolean;
  clean: boolean;
  verbose: boolean;
  json: boolean;
  yes: boolean;
  configPath?: string;
}

export interface EnvironmentConfig {
  env_file: string;
  android_target: 'apk' | 'appbundle';
  ios_export_method: 'ad-hoc' | 'app-store' | 'development' | 'enterprise';
}

export interface PgyerConfig {
  api_key: string;
  android_app_key: string;    // Android app identifier on Pgyer
  ios_app_key: string;         // iOS app identifier on Pgyer
  install_type: number;
  password: string;
  update_description: string;
  build_name: string;
  channel_shortcut: string;
}

export interface FlutterConfig { use_fvm: boolean | 'auto'; }
export interface LoggingConfig { level: 'debug' | 'info' | 'warn' | 'error'; }

export interface Build2PgyerConfig {
  version: '1.0.0';
  environments: { dev: EnvironmentConfig; prod: EnvironmentConfig };
  flutter: FlutterConfig;
  pgyer: PgyerConfig;
  logging: LoggingConfig;
}

export interface ResolvedConfig {
  flavor: 'dev' | 'prod';
  env: EnvironmentConfig;
  flutter: FlutterConfig;
  pgyer: PgyerConfig;
  logging: LoggingConfig;
  options: BuildOptions;
}
