![URDF Visualizer 横幅](media/images/URDF-Visualizer-banner.jpg)

# URDF Visualizer

[English](README.md) · 简体中文

在 VS Code 中预览 URDF 和 Xacro 机器人模型。可以拖动关节，查看连杆的碰撞几何体和等效惯量盒，也可以直接在模型表面选点测量。界面支持简体中文和英文。

## 打开预览

1. 在 VS Code 1.70 或更高版本的**扩展**面板搜索并安装 **URDF Visualizer**（`morningfrog.urdf-visualizer`）。如果已有发行版 `.vsix` 文件，可在扩展面板的 **…** 菜单中选择**从 VSIX 安装**。[扩展市场](https://marketplace.visualstudio.com/items?itemName=MorningFrog.urdf-visualizer) · [发行包](https://github.com/MorningFrog/urdf-visualizer/releases)
2. 打开模型所在的工作区文件夹，在编辑器中选中 `.urdf` 或顶层 `.xacro` 文件。只用基本几何体或同目录网格的 URDF 也可以单独打开。
3. 在命令面板运行 **URDF Visualizer: 预览 URDF/Xacro**，或点击编辑器工具栏的眼睛图标。预览会在编辑器旁边打开。

![5.3.0 实录（2 倍速）。打开 LEAP Hand 预览，用关节滑块弯曲手指，查看碰撞几何体，再复位关节并旋转视角。](media/images/demonstration.gif)

## 配置软件包与网格路径

如果模型使用 `package://` 或 Xacro 的 `$(find …)`，请在模型所属工作区文件夹的 `.vscode/settings.json` 中，将 ROS 包名映射到包目录。例如，工作区中有文件 `src/arm_description/meshes/base.stl`，可使用以下配置。

```json
{
  "urdf-visualizer.packages": {
    "arm_description": "src/arm_description"
  }
}
```

模型随后就能通过 `package://arm_description/meshes/base.stl` 引用网格。普通相对路径（如 `meshes/base.stl`）则从预览文档所在目录解析。支持的网格格式有 STL、OBJ、DAE、glTF 和 GLB。

| 包路径配置值 | 对应目录 |
| --- | --- |
| `src/arm_description` | 相对于预览文档所属的工作区文件夹。如果文档位于工作区以外，则相对于文档所在目录。 |
| `${workspaceFolder}/src/arm_description` | 显式指定预览文档所属的工作区文件夹。 |
| `${workspaceFolder:shared}/tools` | 多根工作区中名为 `shared` 的根目录下的 `tools`。 |
| `${env:ROBOT_ASSETS}/arm_description` | 使用扩展宿主进程可读取的环境变量。 |
| 绝对路径 | 直接指定包目录，也可指向工作区外的软件包。 |

Xacro 支持文件包含、属性作用域、惰性求值和 `xacro.load_yaml()`。相对 YAML 路径以表达式所在的 Xacro 目录为基准，文件的实际路径须位于扩展宿主文件系统上的工作区文件夹内。ROS 2 模型可以通过关节的位置状态接口（`state_interface`）提供 `initial_value`，旋转关节使用弧度，移动关节使用米。

## 查看与刷新模型

| 操作 | 方法 |
| --- | --- |
| 调整视角 | 在空白处按住左键拖动可旋转，按住右键拖动可平移，滚动滚轮可缩放。 |
| 移动关节 | 拖动连接到可动关节的连杆，或使用关节滑块。 |
| 检查几何体 | 切换可视几何体、碰撞几何体、惯量盒和坐标系。连杆树可以切换整个分支的可见性，平铺列表可以只切换一个连杆。 |
| 编辑被包含的 Xacro | 先预览顶层 Xacro，再点击文件名旁的锁。开启保存刷新后，保存子 Xacro 会刷新锁定的顶层模型。 |
| 手动刷新或切换文件 | **重新加载**会刷新当前预览目标。要主动切换文件，在编辑器中选中另一个模型并再次运行预览命令。 |

新模型加载期间，上一次成功的模型仍然可见。解析失败时，错误消息会指出本次请求的文件，预览标题仍对应画面中的模型。如果缺少软件包，提示会列出需要添加映射的包名。

## 在模型上测量

在预览中选择测量工具，然后点击模型表面选点。

| 工具 | 选点方式 |
| --- | --- |
| 坐标 | 依次点击要查看的点，每个点的坐标都会保留在画面上。 |
| 距离 | 依次点击 A、B、C 三点，即可同时读出 A–B 和 B–C 两段长度。继续选点可添加下一段。 |
| 角度 | 依次选三点，第二点为角的顶点。选中第三点即完成。 |
| 面积 | 沿边界依次选取至少三个顶点，按 **Enter** 闭合轮廓。 |

点数足够时，按 **Enter** 或双击可完成测量，按 **Esc** 可退出工具。在预览设置中可调整长度单位、角度单位和标签精度。面积使用所选长度单位的平方。

任意平面上的凹多边形都可以测量。选点不共面时，读数是画面中三角曲面的面积。请选择没有自相交的边界，以获得有定义的面积。

![5.3.0 实录（2 倍速）。在机械手上点选三处，查看三组坐标。按相同顺序再选三点，读取两段长度，随后测量角度和凹多边形面积。](media/images/measure.gif)

## 设置预览默认值

在 VS Code 设置中搜索 `@ext:morningfrog.urdf-visualizer`。在 `settings.json` 中使用下表的键名时，需要加上前缀 `urdf-visualizer.`。

| 设置 | 默认值 | 作用 |
| --- | --- | --- |
| `renderOnSave` | `true` | 保存 URDF 或 Xacro 时刷新预览。 |
| `reRenderWhenSwitchFile` | `true` | 预览未锁定时跟随当前活动的 URDF 或 Xacro。 |
| `cacheCameraView` | `true` | 切回文件时恢复相机视角。 |
| `cacheJointValues` | `false` | 切回文件时恢复已调整的关节值。 |
| `cacheMesh` | `true` | 在同一预览面板中复用已加载的网格。 |
| `backgroundColor` | `"#cccccc"` | 设置预览背景色。 |
| `showTips` | `true` | 显示鼠标和键盘操作提示。 |
| `highlightJointWhenHover` / `highlightLinkWhenHover` | `true` / `false` | 悬停时高亮相应的关节或连杆坐标系。 |

下表列出预览外观的初始设置。打开预览后，也可以直接在界面中调整。

| 接在 `urdf-visualizer.` 之后的前缀 | 分组 | 设置项 |
| --- | --- | --- |
| `default.` | 几何体与颜色 | `showVisual`、`showCollision`、`showInertia`、`showInertiaWhenHover`、`collisionColor`、`inertiaColor` |
| `default.` | 坐标系 | `showWorldFrame`、`showJointFrames`、`showLinkFrames`、`jointFrameSize`、`linkFrameSize` |
| `default.` | 单位 | `lengthUnit`（`meter`、`centimeter`、`millimeter`）和 `angleUnit`（`degree`、`radian`） |
| `default.measurement.` | 标签与样式 | `precision`、`useSciNotation`、`labelSize`、`labelColor`、`lineThickness`、`lineColor`、`pointSize`、`pointColor`、`surfaceColor` |

## 5.3.0 版本变化

- **修复** 解决连续保存或切换文件时预览错乱、多根工作区包路径错配和凹多边形面积不准的问题。
- **增加** 新版操作实录演示关节控制、多点坐标和连续线段测距。
- **优化** 静止场景停止重绘，重复引用的网格共享一次加载，替换模型时释放 GPU 资源。

[完整更新日志](CHANGELOG.md) · [开发与测试指南](DEVELOPING.md)
