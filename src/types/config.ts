/** CLI dynamic options — passed as arguments, not stored in config file */
export interface BuildOptions {
  flavor: 'dev' | 'prod';
  target: 'all' | 'apk' | 'appbundle' | 'ipa';
  upload: boolean;
  splitPerAbi: boolean;
  clean: boolean;
  verbose: boolean;
  json: boolean;
  yes: boolean;                      // -y: skip warnings, use all defaults
  configPath?: string;
}

/** Static per-environment configuration */
export interface EnvironmentConfig {
  env_file: string;
  android_target: 'apk' | 'appbundle';
  ios_export_method: 'ad-hoc' | 'app-store' | 'development' | 'enterprise';
  required_fields: string[];
}

/** Pgyer credentials + upload options */
export interface PgyerConfig {
  api_key: string;
  install_type: number;
  password: string;
  update_description: string;       // 更新说明（显示在 Pgyer 下载页）
  build_name: string;               // 自定义版本名称，留空使用 APK/IPA 内部名称
  channel_shortcut: string;         // 渠道短链接标识，如 "beta"
}

/** Flutter toolchain preferences */
export interface FlutterConfig {
  use_fvm: boolean | 'auto';
}

/** Logging preferences */
export interface LoggingConfig {
  level: 'debug' | 'info' | 'warn' | 'error';
}

/** Top-level static config schema — matches build2pgyer.config.yaml */
export interface Build2PgyerConfig {
  version: '1.0.0';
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
