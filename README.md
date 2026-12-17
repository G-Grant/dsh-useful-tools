# dsh-useful-tools

DeepSeek Harness 插件：主题皮肤切换、长文本转附件、将已有 Worktree 自动显示为工作区子目录，以及会话列表的模型徽标、运行文案轮换和会话级变更文件过滤。

## 设置

在「设置 → 工具集合」中：

- **主题皮肤**：内置「犬夜叉」皮肤，点击预览图切换并立即生效，默认启用。
- **长文本转附件**：默认开启。粘贴超过 1000 字或 15 行的文本时，自动转为 TXT 附件。

| 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| `qThemeId` | `inuyasha` | 当前皮肤，目前仅 `inuyasha`（犬夜叉） |
| `pastedTextEnabled` | `true` | 是否将长文本粘贴转为附件 |

## 会话体验

- **模型徽标**：会话列表每行标题前显示所选模型厂商的图标（DeepSeek、OpenAI、GLM、Qwen、Claude、Gemini、Meta）；无法识别的模型用名称首字母色块代替。
- **运行文案轮换**：运行状态里的「深度求索中 / Deep diving」按固定间隔轮换为随机短句（中英文各一组），只替换状态行，不影响正文与用户消息。
- **变更文件过滤**：改动文件卡片只列出当前会话中实际成功 `write`/`edit` 的文件，过滤掉其他来源的改动。

## 主题素材

「犬夜叉」使用用户提供的图片素材，已随插件离线打包。

## 自动归组

进入桌面时，插件自动发现各工作区仓库中已有的 Worktree，并注册为独立工作区；随后切换到内置的「工作区树」分组，使 Worktree 显示在所属仓库的子目录下。该功能只读发现并注册，不创建、修改、合并或删除 Worktree。

## 安装

```sh
pnpm install
pnpm run build:all

# 链接到某个 profile（桌面版 profile 名为 desktop）
dsh plugin --profile desktop add "link:$(pwd)"
```

## 开发

```sh
pnpm run typecheck
pnpm test
pnpm run build:all
```

- `src/index.ts`：宿主侧配置与启动时 Worktree 自动注册
- `src/git.ts`：只读 Worktree 发现
- `src/current-session-changes.ts`：改动文件卡片按会话过滤
- `src/client/index.tsx`：设置页与客户端功能入口
- `src/client/theme.ts`、`src/client/themes/`：皮肤目录与主题样式
- `src/client/features/`：长文本转附件、工作区树分组、模型徽标与运行文案轮换
