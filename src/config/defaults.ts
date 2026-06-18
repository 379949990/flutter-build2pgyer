import type { Build2PgyerConfig } from '../types/config.js';

export const DEFAULT_CONFIG: Build2PgyerConfig = {
  version: '1.0.0',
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
  flutter: { use_fvm: 'auto' },
  pgyer: {
    api_key: '',
    install_type: 2,
    password: '',
    update_description: '',
    build_name: '',
    channel_shortcut: '',
  },
  logging: { level: 'info' },
};

/**
 * Template for `build2pgyer init` — YAML with explanatory comments.
 * Comments are the primary reason for choosing YAML over JSON.
 */
export const CONFIG_TEMPLATE = `# build2pgyer v1.0.0 — Flutter 多平台构建与 Pgyer 分发配置
# 放置于 Flutter 项目根目录
# yaml-language-server: \$schema=https://unpkg.com/flutter-build2pgyer/schema.json

version: "1.0.0"

# ====== 环境配置 ======
environments:
  dev:
    # dart-define-from-file 环境 JSON 文件路径
    env_file: env/dev.json
    # Android 默认构建目标: apk | appbundle
    android_target: apk
    # iOS 导出方式: ad-hoc | app-store | development | enterprise
    ios_export_method: ad-hoc

  prod:
    env_file: env/prod.json
    android_target: appbundle
    ios_export_method: app-store
    # prod 构建前校验这些字段在环境 JSON 中非空（安全门禁）
    required_fields:
      - API_BASE_URL

# ====== Flutter 工具链 ======
flutter:
  # auto = 自动检测 fvm 是否存在; true = 强制 fvm flutter; false = 裸 flutter
  use_fvm: auto

# ====== Pgyer（蒲公英）内测分发 ======
# 文档: https://www.pgyer.com/doc/view/api_upload
pgyer:
  # API Key（推荐通过环境变量 PGYER_API_KEY 或 .env 文件设置，不入 git）
  api_key: "\${PGYER_API_KEY}"
  # 安装方式: 1=公开, 2=密码安装, 3=邀请安装
  install_type: 2
  # 安装密码（install_type=2 时必填）
  password: ""
  # 更新说明（显示在 Pgyer 下载页的版本更新日志）
  update_description: ""
  # 自定义版本名称（留空使用 APK/IPA 内部名称）
  build_name: ""
  # 渠道短链接标识（如 "beta"、"qa"）
  channel_shortcut: ""

# ====== 日志 ======
logging:
  level: info    # debug | info | warn | error
`;
