# dsh-useful-tools

DeepSeek Harness 插件：主题皮肤切换、长文本转附件，以及将已有 Worktree 自动显示为工作区子目录。

## 设置

在「设置 → 插件配置」中：

- **主题皮肤**：每套皮肤都有预览图，点击即可切换并立即生效。内置「雪林」「花野」「湖山」和「蓝色大肥鱼」，默认使用浅色的「雪林」。
- **长文本转附件**：默认开启。粘贴超过 1000 字或 15 行的文本时，自动转为 TXT 附件。

| 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| `qThemeId` | `snow` | 当前皮肤：`snow`（雪林）、`bloom`（花野）、`lake`（湖山）或 `bluefish`（蓝色大肥鱼） |
| `pastedTextEnabled` | `true` | 是否将长文本粘贴转为附件 |

## 主题素材

「雪林」「花野」「湖山」的背景照片来自 [Unsplash](https://unsplash.com/license)，已随插件离线打包：

- 雪林：[雾雪松林](https://images.unsplash.com/photo-1491002052546-bf38f186af56)
- 花野：[Henry Be · 虞美人草坡](https://unsplash.com/photos/orange-flowers-IicyiaPYGGI)
- 湖山：[暮色湖山](https://images.unsplash.com/photo-1493246507139-91e8fad9978e)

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
- `src/client/index.tsx`：设置页与客户端功能入口
- `src/client/theme.ts`、`src/client/themes/`：皮肤目录与主题样式
- `src/client/features/`：长文本转附件与工作区树分组
