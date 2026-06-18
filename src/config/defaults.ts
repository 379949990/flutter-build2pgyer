import type { Build2PgyerConfig } from '../types/config.js';

export const DEFAULT_CONFIG: Build2PgyerConfig = {
  version: '1.0.0',
  environments: {
    dev: { env_file: 'env/dev.json', android_target: 'apk', ios_export_method: 'ad-hoc' },
    prod: { env_file: 'env/prod.json', android_target: 'appbundle', ios_export_method: 'app-store' },
  },
  flutter: { use_fvm: 'auto' },
  pgyer: {
    api_key: '',
    android_app_key: '',
    ios_app_key: '',
    install_type: 1,
    password: '',
    update_description: '',
    build_name: '',
    channel_shortcut: '',
  },
  logging: { level: 'info' },
};

export const CONFIG_TEMPLATE = `# build2pgyer v1.0.0 — Flutter 多平台构建与 Pgyer 分发配置
# 放置于 Flutter 项目根目录
# yaml-language-server: \$schema=https://unpkg.com/flutter-build2pgyer/schema.json

version: "1.0.0"

# ====== 环境配置 ======
environments:
  dev:
    env_file: env/dev.json
    android_target: apk           # apk | appbundle
    ios_export_method: ad-hoc     # ad-hoc | app-store | development | enterprise

  prod:
    env_file: env/prod.json
    android_target: appbundle
    ios_export_method: app-store

# ====== Flutter 工具链 ======
flutter:
  use_fvm: auto    # auto | true | false

# ====== Pgyer（蒲公英）内测分发 ======
pgyer:
  # API Key（在 Pgyer 后台「应用管理」→「API」中获取，所有应用共用）
  api_key: "\${PGYER_API_KEY}"
  # Android / iOS 在 Pgyer 的 App Key（上传响应中的 appKey 字段）
  android_app_key: ""
  ios_app_key: ""
  # 安装方式: 1=公开, 2=密码安装, 3=邀请安装
  install_type: 1
  password: ""
  update_description: ""
  build_name: ""
  channel_shortcut: ""

logging:
  level: info    # debug | info | warn | error
`;
