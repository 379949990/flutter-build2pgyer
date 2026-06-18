/** CLI dynamic options — passed as arguments, not stored in build2pgyer.json */
export interface BuildOptions {
  flavor: 'dev' | 'prod';
  target: 'all' | 'apk' | 'appbundle' | 'ipa';
  upload: boolean;
  splitPerAbi: boolean;
  clean: boolean;
  verbose: boolean;
  json: boolean;
  configPath?: string;
}

/** Static per-environment configuration (from build2pgyer.json) */
export interface EnvironmentConfig {
  env_file: string;
  android_target: 'apk' | 'appbundle';
  ios_export_method: 'ad-hoc' | 'app-store' | 'development' | 'enterprise';
  required_fields: string[];
}

/** Pgyer credentials */
export interface PgyerConfig {
  api_key: string;
  install_type: number;
  password: string;
}

/** Flutter toolchain preferences */
export interface FlutterConfig {
  use_fvm: boolean | 'auto';
}

/** Logging preferences */
export interface LoggingConfig {
  level: 'debug' | 'info' | 'warn' | 'error';
}

/** Top-level static config schema */
export interface Build2PgyerConfig {
  version: '1';
  environments: {
    dev: EnvironmentConfig;
    prod: EnvironmentConfig;
  };
  flutter: FlutterConfig;
  pgyer: PgyerConfig;
  logging: LoggingConfig;
}

/** Merged runtime config: static config + resolved dynamic options */
export interface ResolvedConfig {
  flavor: 'dev' | 'prod';
  env: EnvironmentConfig;
  flutter: FlutterConfig;
  pgyer: PgyerConfig;
  logging: LoggingConfig;
  options: BuildOptions;
}
