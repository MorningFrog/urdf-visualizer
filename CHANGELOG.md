# Changelog

## [5.3.0]

**修复 / Fixed**

- 连续保存、切换文件或刷新时只显示最新请求。解析失败会提示文件名，并保留上次有效的模型、标题、视角和关节状态。

  Rapid saves, file switches and reloads show only the latest request. Parse errors identify the file and preserve the last valid model, title, camera view and joint state.
- 多根工作区按模型所属文件夹解析包路径。不同目录中内容相同的 URDF 各自加载对应的网格和纹理。

  Package paths resolve from the model’s workspace folder. Identical URDF files in different directories load their own meshes and textures.
- ROS 2 初始关节值取自位置状态接口。

  Read initial ROS 2 joint values from the position state interface.
- 凹多边形的面积读数与填充区域一致。

  Corrected area measurements for concave polygons to match the displayed fill.

**增加 / Added**

- 新版操作与测量演示涵盖关节控制、碰撞几何体、多点坐标、连续测距、角度和凹多边形面积。

  New recordings demonstrate joint controls, collision geometry, multiple coordinate labels, consecutive segment lengths, angles and concave areas.

**优化 / Improved**

- 面积测量使用 m²、cm² 和 mm²，主惯量单位显示为 kg·m²。

  Area measurements use m², cm² and mm². Principal moments of inertia use kg·m².
- 静止场景停止重绘，重复引用的网格只加载一次，替换模型时释放 GPU 资源。

  Idle scenes stop redrawing. Repeated mesh references share a load within each model, and replacing a model releases its GPU resources.

**维护 / Maintenance**

- 更新构建和测试依赖，增加异步请求乱序测试与 Webview 类型检查。VS Code 1.70 冒烟测试等待模型完成加载。

  Updated build and test dependencies. Added out-of-order loading tests and Webview type checks. The VS Code 1.70 smoke test waits for the model to load.

## [5.2.2]

**修复 / Fixed** · 感谢 / Thanks to @Mr-tooth (#34)

- 恢复 URDF/Xacro 胶囊可视与碰撞几何体的尺寸、位姿、材质和透明度。参数无效时显示错误并保留上次有效预览。

  Restored capsule dimensions, poses, materials and opacity for visual and collision geometry. Invalid parameters report an error and preserve the last valid preview.

## [5.2.1]

**修复 / Fixed**

- 加固 Xacro 的 XML/YAML 解析和表达式属性访问，保留宏、文件包含、惰性属性和字典访问。更新受影响的构建与测试依赖。

  Hardened Xacro XML/YAML parsing and expression property access while preserving macros, includes, lazy properties and dictionary lookups. Updated vulnerable build and test dependencies.

**增加 / Added**

- 为扩展和 Webview 增加锁文件安装、依赖审计和 VS Code 兼容性检查。

  Added locked installs and dependency audits for both projects, plus VS Code compatibility checks.

**删除 / Removed**

- 移除 GitHub Actions 自动安全与兼容性检查，改为本地验证和手动发布。

  Removed the automated security and compatibility workflow. Checks run locally and releases are triggered manually.

## [5.2.0]

**增加 / Added** · 感谢 / Thanks to @legalaspro

- 支持 `xacro.load_yaml()` 读取工作区 YAML。锁定顶层 Xacro 预览后，保存子文件会刷新顶层模型。

  Added `xacro.load_yaml()` for workspace YAML files. Locking the top-level Xacro preview lets it refresh when an included file is saved.
- 连杆列表支持树形和平铺视图。

  Added tree and flat views for links.

**优化 / Improved**

- ROS 2 Xacro 属性解析更接近 Python Xacro，支持局部作用域、惰性求值、顶层属性和带替换表达式的属性。

  Aligned ROS 2 Xacro property handling with Python Xacro for local scope, lazy evaluation, top-level properties and substitutions.

## [5.1.0]

**增加 / Added**

- 支持惯量可视化，可通过 `urdf-visualizer.default.showInertia` 和 `urdf-visualizer.default.showInertiaWhenHover` 配置。

  Added inertia visualization with the `urdf-visualizer.default.showInertia` and `urdf-visualizer.default.showInertiaWhenHover` settings.

## [5.0.4]

**修复 / Fixed**

- 修正 Xacro 宏参数空值解析，恢复找不到软件包时的提示。

  Fixed empty Xacro macro arguments and restored missing-package notifications.

## [5.0.3]

**修复 / Fixed**

- 修正网格文件中的纹理路径解析。

  Fixed texture paths in mesh files.

## [5.0.2]

**修复 / Fixed**

- 修正控制面板异常换行。

  Fixed unexpected line breaks in the control panel.

## [5.0.1]

**修复 / Fixed**

- 修正角度显示单位从度切换为弧度时的报错（#20）。

  Fixed an error when switching from degrees to radians. (#20)

## [5.0.0]

**增加 / Added**

- 支持单独切换连杆可见性，并从 VS Code 设置调整预览默认值。

  Added per-link visibility controls and configurable preview defaults in VS Code settings.
- 切换文件时可保留视角和关节值，由 `urdf-visualizer.cacheCameraView` 和 `urdf-visualizer.cacheJointValues` 控制。

  Added settings to retain the camera view and joint values across file switches (`urdf-visualizer.cacheCameraView` and `urdf-visualizer.cacheJointValues`).
- Xacro 支持幂运算符 `**`。感谢 @IvanFan-Van (#19)。

  Added the Xacro exponentiation operator `**`. Thanks to @IvanFan-Van (#19).

**优化 / Improved**

- 重新设计预览界面。

  Redesigned the preview interface.

## [4.8.0]

**增加 / Added**

- 新增测量设置面板，可调整单位、精度、科学计数法、标签字号，以及线和点的颜色与大小。

  Added a measurement panel for units, precision, scientific notation, label size, line width and color, and point size and color.

## [4.7.0]

**增加 / Added**

- 缓存相机视角，切回 URDF/Xacro 文件时可恢复之前的位置。

  Added camera caching to restore the previous view when returning to a URDF/Xacro file.

## [4.6.1]

**修复 / Fixed**

- 恢复 STL 网格颜色。

  Restored STL mesh colors.

## [4.6.0]

**增加 / Added**

- 新增网格缓存，加快重复资源的加载。可通过 `urdf-visualizer.cacheMesh` 配置。

  Added mesh caching to speed up repeated loads. Configure it with `urdf-visualizer.cacheMesh`.

## [4.5.1]

**修复 / Fixed**

- 修正关节名称包含 `.` 时列表无法显示的问题。

  Fixed the joint list failing to display when a joint name contained `.`.

## [4.5.0]

**增加 / Added**

- 支持更多数学表达式。

  Added support for more mathematical expressions.

**优化 / Improved**

- 改进找不到软件包时的提示。

  Clarified missing-package messages.

## [4.4.0]

**增加 / Added**

- 悬停时可在模型前方高亮关节或连杆坐标系，默认高亮关节。相关设置为 `urdf-visualizer.highlightJointWhenHover` 和 `urdf-visualizer.highlightLinkWhenHover`。

  Added hover highlighting that draws frames in front of the model. Joint frames are highlighted by default. Configure this with `urdf-visualizer.highlightJointWhenHover` and `urdf-visualizer.highlightLinkWhenHover`.

**优化 / Improved**

- `urdf-visualizer.packages` 支持省略 `${workspaceFolder}` 的相对路径。坐标系尺寸随模型缩放，关节的显示和调节也有改进。

  Package mappings accept relative paths without `${workspaceFolder}`. Frames scale with the model, and joint display and adjustment have been improved.

## [4.3.4]

**修复 / Fixed**

- 恢复 Xacro 通过 `file://$(find <package_name>)` 加载网格。[#14](https://github.com/MorningFrog/urdf-visualizer/issues/14)

  Fixed Xacro mesh loading with `file://$(find <package_name>)`.

## [4.3.3]

**修复 / Fixed**

- 修正首次打开预览时模型偶尔无法加载的问题。

  Fixed intermittent model loading failures when first opening a preview.

## [4.3.2]

**修复 / Fixed**

- 修正首次打开预览时隐藏的碰撞几何体仍可被选中的问题。

  Fixed hidden colliders accepting input when a preview first opened.

**增加 / Added**

- 增加部分选项的提示和关节轴显示。

  Added option tooltips and a joint axis display.

**优化 / Improved**

- 关节和连杆坐标系分别使用实线和虚线，悬停时高亮对应坐标系。

  Joint and link frames use solid and dashed lines respectively. Hovering highlights the corresponding frames.

## [4.3.1]

**修复 / Fixed**

- 修正测量图标与当前工具不同步的问题。

  Fixed measurement icons falling out of sync with the active tool.

**增加 / Added**

- 支持测量点坐标。

  Added point coordinate measurements.

**优化 / Improved**

- 改进角度读数的显示。

  Improved angle labels.

## [4.2.0]

**修复 / Fixed**

- 悬停提示和操作遵循可视与碰撞几何体的可见性。

  Fixed tooltips and interactions to respect visual and collision geometry visibility.

**增加 / Added**

- 悬停时显示连杆名称。

  Added link names on hover.

## [4.1.2]

**增加 / Added**

- 支持切换世界坐标系的可见性。

  Added a world frame visibility toggle.

## [4.1.1]

**修复 / Fixed**

- 修复 SSH 远程环境中的网格加载。

  Fixed mesh loading on remote SSH hosts.

**优化 / Improved**

- 改进关节类型的显示。

  Improved joint type labels.

## [4.1.0]

**增加 / Added**

- 侧边栏在关节名旁显示类型，连续关节角度可在 −2π 到 2π 之间调节。

  Added joint types beside sidebar joint names and a −2π to 2π adjustment range for continuous joints.

**优化 / Improved**

- 升级 Three.js，以改善与新版 NVIDIA 驱动的兼容性。

  Updated Three.js to improve compatibility with newer NVIDIA drivers.

## [4.0.1]

**修复 / Fixed**

- 修复 VS Code 1.75 之前的版本在 URDF 未关联 XML 时无法预览的问题。

  Restored previews on VS Code versions below 1.75 when URDF files are not associated with XML.

**增加 / Added**

- 支持切换操作提示的可见性。

  Added a toggle for interaction tips.

**优化 / Improved**

- 改进操作提示内容。

  Clarified interaction tips.

## [4.0.0]

**增加 / Added**

- 支持多语言界面，自动匹配 VS Code 语言。

  Added a localized interface that follows the VS Code language.

## [3.0.1]

**优化 / Improved**

- 更新 README 图片。

  Updated the README images.

## [3.0.0]

**增加 / Added**

- 支持距离、角度和面积测量，并增加操作提示。

  Added distance, angle and area measurements and interaction tips.

## [2.1.2]

**增加 / Added**

- 预览窗口标题显示文件名。

  Added the filename to the preview title.

## [2.1.1]

**优化 / Improved**

- 坐标轴长度随模型尺寸调整。

  Coordinate axes scale with the model.

## [2.1.0]

**优化 / Improved**

- 视野范围自动适配模型尺寸。

  The camera view fits the model size.

## [2.0.6]

**增加 / Added**

- 加载失败时显示提示。

  Added a notification on failure.

## [2.0.5]

**修复 / Fixed**

- 修复开发容器内的网格加载，已在 Docker 中验证。

  Fixed mesh loading in Dev Containers, verified with Docker.

## [2.0.4]

**修复 / Fixed**

- 修复 Windows 网格路径解析。

  Fixed Windows mesh paths.

## [2.0.3]

**修复 / Fixed**

- 修复带外部文件引用的网格加载。

  Fixed loading meshes that reference other files.

## [2.0.2]

**修复 / Fixed**

- 修正 `urdf-visualizer.packages` 中的 `${workspaceFolder}` 解析，以及关节名包含 `/` 时无法生成关节列表的问题。

  Fixed `${workspaceFolder}` expansion in `urdf-visualizer.packages` and joint list creation when a name contains `/`.

## [2.0.1]

**修复 / Fixed**

- 修正可拖动的关节轴妨碍连杆选择的问题。

  Fixed draggable joint axes interfering with link selection.

## [2.0.0]

**增加 / Added**

- 显示关节角度和活动范围。

  Added joint angle and range displays.

## [1.0.0]

**增加 / Added**

- 支持解析 Xacro、预览 URDF，并显示可视几何体、碰撞几何体以及关节和连杆坐标系。

  Added Xacro parsing and URDF previews with visual and collision geometry and joint and link frames.
- 支持拖动关节，悬停时显示关节名称。

  Added joint dragging and joint names on hover.
