# 开发与验证

从仓库根目录运行以下命令。构建和测试使用 `.nvmrc` 指定的 Node.js 22 及 npm，扩展支持 VS Code 1.70 及以上版本。

## 安装与调试

```sh
git clone https://github.com/MorningFrog/urdf-visualizer.git
cd urdf-visualizer
npm run ci:install
npm run compile
```

`ci:install` 按根目录和 `webview/` 的两个锁文件安装依赖。日常运行 `npm install` 也会通过根项目的 `postinstall` 安装前端依赖。提交依赖升级时，同步提交对应的清单和锁文件。

在 VS Code 中打开仓库根目录，选择 **Run Extension** 并按 **F5**。在打开的扩展开发宿主窗口中预览 `scripts/fixtures/capsules.urdf`，即可验证可视几何体和碰撞几何体。断点位置和重新加载方法见[调试速查](vsc-extension-quickstart.md)。

## 从哪里改起

| 任务 | 代码入口 |
| --- | --- |
| 预览命令、文档切换、锁定、错误和标题 | [src/extension.ts](src/extension.ts) |
| Xacro 包含、表达式及 YAML | [src/xacro-parser-instance.ts](src/xacro-parser-instance.ts) |
| 软件包配置和网格、纹理 URI | [src/resource-paths.ts](src/resource-paths.ts) |
| 预览 XML 和 ROS 2 初始关节值 | [src/prepare-preview.ts](src/prepare-preview.ts) |
| Three.js 模型、测量和交互 | [Webview 开发说明](webview/README.md) |
| 用户设置、命令和中英文文案 | [package.json](package.json) · [英文](package.nls.json) · [简体中文](package.nls.zh-cn.json) |

一次预览从宿主发出 `previewStart` 开始。宿主为此次 Xacro 解析创建独立上下文，按预览文档所属的工作区解析包路径，通过 `Webview.asWebviewUri` 转换资源地址，再发送带有相同 `requestId` 的 `urdf` 消息。Webview 在场景外准备模型，确认请求仍有效后替换场景并回送 `previewLoaded`。宿主收到该回执后更新标题。[VS Code 本地资源说明](https://code.visualstudio.com/api/extension-guides/webview#loading-local-content)

## 本地验证顺序

| 从根目录运行 | 验证内容 |
| --- | --- |
| `npm test -- --code-version stable` | 先进行 Webview 类型检查、编译测试、构建前后端并执行 lint，再在稳定版 VS Code 中运行扩展测试。 |
| `npm run test:tooling` | 检查打包文件隔离、网格材质及多边形面积。打包文件检查使用上一步的构建产物。 |
| `npm run test:smoke -- 1.70.0` | 在最低支持版本检查激活、Xacro/YAML 和模型加载回执。需要稳定版测试构建步骤生成的 `out/`、`dist/` 及 `webview/dist/`。 |
| `npm run audit:all` | 分别审计根项目和前端依赖。 |
| `npm run vscode:package -- --out urdf-visualizer.vsix` | 构建生产版本并在当前目录生成可安装的 VSIX。 |

稳定版测试和最低版本冒烟测试都使用独立的用户数据目录，并加载按 VSIX 文件清单生成的临时扩展副本。测试入口来自源码仓库。最低版本冒烟测试直接运行 JavaScript，以兼容其扩展宿主自带的 Node.js。Linux 无桌面会话时，可在两条启动 VS Code 的测试命令前加上 `xvfb-run -a`。

只检查前端类型时运行 `npm run webview:typecheck`。修改预览生命周期或包路径时，可在 [preview.test.ts](src/test/preview.test.ts) 中通过延迟文件读取控制请求完成顺序，覆盖保存、切换、锁定、隐藏、重新初始化及关闭后重开。

### 外部 Xacro 模型集

如果已有 `urdf-visualizer-test` 模型集，可在稳定版测试中追加真实模型回归。以下环境变量示例使用 POSIX shell 语法。

```sh
URDF_VISUALIZER_FIXTURES=/path/to/urdf-visualizer-test npm test -- --code-version stable
```

测试从模型集的 `.vscode/settings.json` 读取包映射。受支持的模型必须完成展开和预览 XML 准备。测试还会核对已知缺包、缺参数和 YAML 越界案例的错误。[模型集测试](src/test/model-fixtures.test.ts)

### 浏览器交互回归

在独立工具目录安装 Playwright 和 Chromium，然后从仓库根目录运行浏览器回归。

```sh
npm install --prefix /tmp/urdf-browser-tools --no-save playwright@1.63.0
/tmp/urdf-browser-tools/node_modules/.bin/playwright install chromium
NODE_PATH=/tmp/urdf-browser-tools/node_modules node scripts/check-webview.cjs
```

测试启动临时 Vite 服务，通过延迟 STL 响应检查过期请求，并验证材质、相机和关节缓存、测量读数、GPU 几何体回收以及静止场景的绘制次数。设置 `URDF_VISUALIZER_FIXTURES` 可额外验证带内嵌纹理的 GLB。设置 `CHROMIUM_EXECUTABLE` 可选择已有的浏览器程序。Windows 下按所用 shell 调整环境变量和工具路径。[浏览器回归脚本](scripts/check-webview.cjs)

## 维护与发布

- 提交信息沿用 Conventional Commits，例如 `fix: preserve the preview after a parse error`。个人排查记录、截图和验证日志存放在 Git 忽略的 `.docs/` 中。
- VS Code API 类型与最低支持版本对齐。升级 Three.js 时对齐运行库和类型，升级 TypeScript 时运行前端类型检查和扩展构建。
- 根项目对 `@vscode/test-cli` 的 Mocha、glob、minimatch 和 `@vscode/vsce` 的 minimatch 使用依赖覆盖。升级这些工具时，结合依赖范围、审计、测试和 VSIX 内容判断是否可以移除覆盖。
- 准备版本时，对齐前后端清单和锁文件中的项目版本，并在更新日志顶部添加 `## [版本号]` 标题。发布工作流按根清单的版本提取该节作为发布说明。[更新日志](CHANGELOG.md)
- 本地验证通过后，维护者可手动触发 GitHub Actions 的 **Release VSCode Extension**。默认的 `dry_run` 会安装、构建和打包。关闭 `dry_run` 后，工作流还会创建 GitHub Release 并发布到 Marketplace。测试和依赖审计在本地执行。[发布工作流](.github/workflows/release.yml)
- 手工创建标签的仓库约定使用 `v` 前缀（如 `v5.3.0`）。当前工作流给 GitHub Release 传入的是清单版本（如 `5.3.0`），预发布会加 `-pre` 后缀。选择工作流发布时应以该工作流实际使用的标签名为准。
