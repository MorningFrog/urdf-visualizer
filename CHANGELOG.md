# Change Log

## [5.3.0]

**简体中文**

- 快速保存、切换文件或手动刷新时，预览只应用最新请求。新模型解析失败时会提示出错的文件，并保留上一次有效的模型、标题、视角和关节状态。
- 在多根工作区中，相对软件包路径按模型所属的工作区文件夹解析。位于不同目录的 URDF 即使文本相同，也能加载各自的网格和纹理。ROS 2 初始关节值取自位置状态接口。
- 修正了凹多边形的面积测量，读数与画面中的三角形填充一致。静止场景停止重绘，同一模型内重复引用的网格共享一次加载，切换模型时释放已替换的 GPU 资源。
- 中英文使用指南更新了操作实录，演示关节控制、碰撞几何体、多点坐标、连续线段测距、角度和凹多边形面积。
- 更新构建和测试依赖，增加异步请求乱序回归测试和 Webview 类型检查。最低支持版本 VS Code 1.70 的冒烟测试会等待模型加载回执。

**English**

- Only the latest preview request takes effect after rapid saves, file switches or manual reloads. If the new model fails to parse, the error identifies the file and the last valid model keeps its title, camera view and joint state.
- Relative package paths in multi-root workspaces resolve from the folder containing the model. Identical URDF files in different directories load their own meshes and textures. ROS 2 initial joint values come from the position state interface.
- Concave polygon measurements use the same triangles for the area and the fill. Idle scenes stop redrawing, repeated mesh references share a load within each model, and replacing a model releases its GPU resources.
- The English and Chinese guides include new recordings of joint controls, collision geometry, multiple coordinate labels, consecutive segment lengths, angles and concave areas.
- Updated build and test dependencies, added regression tests for out-of-order requests and added Webview type checking. The smoke test on VS Code 1.70 waits for the viewer to acknowledge the loaded model.

## [5.2.2]

修复 (感谢 @Mr-tooth, #34):

Fixed (thanks to @Mr-tooth, #34):

- 修复 URDF/Xacro 预览中胶囊几何体缺失的问题，保留 visual/collision 的尺寸、位姿、材质和透明度。

  Fix missing capsule geometry in URDF/Xacro previews while preserving visual/collision dimensions, transforms, materials and opacity.

- 修复胶囊参数无效时预览被清空且没有错误提示的问题，保留上一次成功加载的模型并显示错误信息。

  Fix previews being cleared without an error message when capsule parameters are invalid; keep the last successfully loaded model and show the error.

## [5.2.1]

修复:

Fixed:

- 修复 Xacro XML/YAML 解析及表达式属性访问中的安全问题，保留现有宏、include、惰性属性和正常字典访问功能。

  Harden Xacro XML/YAML parsing and expression property access while preserving macros, includes, lazy properties and normal dictionary access.

- 更新存在漏洞的构建与测试依赖，增加双项目锁文件安装、安全审计和 VS Code 兼容性检查。

  Update vulnerable build/test dependencies and add locked installation, security audits and VS Code compatibility checks for both projects.

## [5.2.0]

增加 (感谢 @legalaspro):

Added (thanks to @legalaspro):

- 改进 ROS 2 xacro 兼容性，支持更接近 Python xacro 的属性解析方式，包括局部属性作用域、惰性属性求值、顶层属性求值，以及带替换表达式的属性解析。

  Improved ROS 2 xacro compatibility with property handling closer to Python xacro, including local property scoping, lazy property evaluation, top-level property evaluation, and substitution-aware property resolution.

- 支持 `xacro.load_yaml()`，可读取工作区内的 YAML 配置并在 xacro 表达式中使用。

  Support `xacro.load_yaml()` for reading YAML configuration files inside the workspace and using them in xacro expressions.

- xacro 预览锁定。锁定后，保存被包含的子 xacro 文件会重新渲染当前顶层预览，而不会切换到刚保存的子文件。

  Xacro preview lock. When locked, saving included child xacro files re-renders the current top-level preview instead of switching to the saved child file.

- Link 列表支持树形视图和扁平视图切换。

  Support switching the Link list between tree view and flat view.

## [5.1.0]

增加:

Added:

- Support inertia visualization, with settings `urdf-visualizer.default.showInertia` and `urdf-visualizer.default.showInertiaWhenHover`.

  惯性可视化支持, 相关设置项为 `urdf-visualizer.default.showInertia` 和 `urdf-visualizer.default.showInertiaWhenHover`.  

## [5.0.4]

修复:

Fixed:

- xacro 宏的空参数值解析问题

  Issue with parsing empty parameter values in xacro macros

- package 未找到时提示不弹出的问题

  Issue with missing prompt when package is not found

## [5.0.3]

修复:

Fixed:

- Mesh 文件中的纹理路径解析问题

  Issue with texture path parsing in mesh files

## [5.0.2]

修复:

Fixed:

- 控制界面异常换行问题

  Issue with abnormal line breaks in the control panel

## [5.0.1]

修复:

Fixed:

- 角度显示单位从角度切换为弧度时的报错(#20)

  Error when switching angle display unit from degree to radian (#20)


## [5.0.0]

增加:

Added:

- 新的 UI 设计

  New UI design

- 可以切换各 Link 的显示状态

  Toggle display of each Link

- 添加了各设置的默认配置, 可以通过 VSCode 设置进行调整

  Default configurations for each setting, adjustable through VSCode settings

- 在切换文件时保留视角和关节角度状态(可通过 `urdf-visualizer.cacheCameraView` 和  `urdf-visualizer.cacheJointValues` 设置启用/禁用)

  Preserve camera view and joint angle states when switching files (configurable with `urdf-visualizer.cacheCameraView` and `urdf-visualizer.cacheJointValues` settings)

- xacro 解析支持 `**` 运算符(幂运算), 感谢 @IvanFan-Van (#19)

  Support for `**` operator (exponentiation) in xacro parsing, thanks to @IvanFan-Van (#19)

## [4.8.0]

增加:

Added:

- 测量工具设置面板, 可设置长度和角度测量单位、是否显示精度、是否使用科学计数法显示、标签字体大小、线条颜色和粗细、点颜色和大小等.

  Measurement tool settings panel to configure length and angle units, display precision, use of scientific notation, label font size, line color and thickness, point color and size, etc.

## [4.7.0]

增加:

Added:

- 相机视角缓存. 使得在不同 URDF/Xacro 文件中切换时恢复之前的相机位置.

  Camera view caching. Restores the previous camera position when switching between different URDF/Xacro files.

## [4.6.1]

修复:

Fixed:

- 恢复 STL 文件的颜色显示

  Restore color display of STL files

## [4.6.0]

增加:

Added:

- 支持 mesh 缓存, 加速同一资源文件的加载

  Support for Mesh caching to speed up loading for the same resource files

- `urdf-visualizer.cacheMesh` 设置: 是否使用 mesh 缓存

  `urdf-visualizer.cacheMesh` setting: enable/disable mesh caching

## [4.5.1]

修复:

Fixed:

- 当 Joint 名称中出现 `.` 时列表无法显示

  The list fails to display when there is a `.` in the Joint name

## [4.5.0]

增加:

Added:

- 支持更多数学表达式

  Support for more mathematical expressions

优化:

Improved:

- 找不到包时的提示更友好

  More user-friendly prompts when packages are not found

## [4.4.0]

增加:

Added:

- 鼠标悬停时强制顶端高亮显示 joint 坐标系或/和 link 坐标系(默认显示 joint 坐标系)

  Force highlighting of joint frames or/and link frames (joint frames shown by default) when hovering.

- `urdf-visualizer.highlightJointWhenHover` 和 `urdf-visualizer.highlightLinkWhenHover` 可用于设置鼠标悬停时强制顶端高亮显示 joint 坐标系或/和 link 坐标系

  `urdf-visualizer.highlightJointWhenHover` and `urdf-visualizer.highlightLinkWhenHover` can be used to configure whether to force highlighting of joint frames or/and link frames when hovering.

优化:

Improved:

- `urdf-visualizer.packages` 可以直接使用相对路径，不再需要添加 `${workspaceFolder}`

  `urdf-visualizer.packages` now supports relative paths directly, eliminating the need to add `${workspaceFolder}`.

- 优化坐标系的显示，使其根据模型尺度自动调整尺寸

  Optimized the display of coordinate frames, automatically adjusting their size based on the model scale. 

- 优化关节的显示和调节

  Improved the display and adjustment of joints. 

## [4.3.4]

修复:

Fixed:

- Bug: Cannot load mesh files using `file://$(find <package_name>)` syntax in xacro files ([Issue#14](https://github.com/MorningFrog/urdf-visualizer/issues/14))
  
  Bug: Xacro 文件中 Mesh 使用 `file://$(find <package_name>)` 无法正常加载资源 ([Issue#14](https://github.com/MorningFrog/urdf-visualizer/issues/14))

## [4.3.3]

修复:

Fixed:

- Bug: 第一次打开时有时不会加载模型
  
  Bug: Sometimes the model does not load when opened for the first time

## [4.3.2]

增加:

Added: 

- 部分选项的提示
  
  Tooltips for certain options

- Joint 的轴显示

  Display for Joint axis

优化:

Improved: 

- Joint 和 Link 坐标系分别采用实线和虚线以加以区分

  Differentiated Joint and Link coordinate frames with solid and dashed lines, respectively

- 鼠标悬停在模型上时高亮对应的 Joint 和 Link 坐标系

  Highlighted corresponding Joint and Link coordinate frames when hovering over the model

修复:

Fixed:

- Bug: 初次打开时 Collider 意外得可操作(即使没有显示)

  Bug: Colliders were unintentionally interactive upon initial launch

## [4.3.1]

增加:

Added:

- 坐标值的测量
  
  Measurement of coordinate values

优化:

Improved:

- 测量角度的显示

  The display of measured angle

修复:

Fixed:

- 测量时图标和功能的同步
  
  Synchronizing icons and functions during measurement

## [4.2.0]

- 在鼠标悬停时增加了 Link 名称的显示

  Added display of Link names when hovering.

- 修复以下 bug: 不论 Visual 和 Collider 是否显示, 都按照 Visual 来显示提示和进行操作
  
  Fix the bug: Operations and prompts always follow the Visual, ignoring Collider visibility.

## [4.1.2]

- 增加了世界坐标系的显示和隐藏的切换
  
  Added a toggle to show/hide the world frame.

## [4.1.1]

- 修复了 SSH remote server 中加载 mesh 的问题
  
  Fixed the issue of loading mesh in SSH remote server

- 优化了关节类型的显示
  
  Optimized the display of joint types

## [4.1.0]

- 侧边栏的 Joint 右侧增加类型提示.
  
  Add type prompts to the right of the Joint name in the sidebar.

- continuous 关节角度可以在 $-2\pi$-$2\pi$ 之间调节.
  
  The continuous joint angle can be adjusted from $-2\pi$ to $2\pi$.

- 使用更高版本的 `Three.js`, 这可能解决与Nvidia高版本驱动不相容的问题.
  
  Using a higher version of `Three.js`, it may solve the issue of incompatibility with Nvidia's higher version drivers.

## [4.0.1]

- 修复了 1.75 版本以下 VSCode 在 urdf 未被配置为 xml 时无法预览的问题.
  
  Fixed the issue where VSCode below version 1.75 cannot preview when urdf is not configured as XML.

- 优化了操作提示, 添加了切换操作提示显示与否的设置.
  
  Optimized the operation tips and added a setting to switch the display of operation tips.

## [4.0.0]

- 添加了多语言支持(i18n), 根据 VSCode 语言自动选择扩展语言
  
  Added multilingual support (i18n), automatically selecting extension languages based on VSCode language.

## [3.0.1]

- 更新 README 素材
  
  Update README images

## [3.0.0]

- 增加了距离、角度和面积的测量功能
  
  Add measurement functions for distance/angle/area.
- 增加了操作指示
  
  Add operation prompts

## [2.1.2]

- 预览窗口标题将显示文件名
  
  The title of the preview window will display the file name.

## [2.1.1]

- 坐标系的长度会自动匹配模型尺寸.
  
  The length of the coordinate system will automatically match the model size.

## [2.1.0]

- 视野范围将与模型尺寸相匹配.
  
  The field of view will match the size of the model.

## [2.0.6]

- 增加了失败时的提示
  
  Added failure prompt.

## [2.0.5]

- 修复了容器中加载 mesh 文件的问题.
  
  Fix the problem of loading mesh files in DevContainers (tested in Docker container).

## [2.0.4]

- 修复了 Windows 系统下 mesh 文件路径问题.
  
  Fix the problem of loading mesh files in Windows OS.

## [2.0.3]

- 修复了 mesh 文件中包含其他文件时无法加载的问题.
  
  Fix the problem of loading mesh files containing subfiles.

## [2.0.2]

- 修复了 `urdf-visualizer.packages` 设置中包含 `${workspaceFolder}` 无法解析的问题
  
  Fixed some known issues such as `urdf-visualizer.packages` containing `${workspaceFolder}`.
- 修复了 joint 名称中包含 `/` 导致无法创建关节列表的问题
  
  Fixed the issue with joint names contained `/`

## [2.0.1]

- 修复关节轴能被拖动导致难以选中某些link的问题
  
  Fix the problem of dragging of links while visualizing frames.

## [2.0.0]

- 增加了关节角度和范围的显示
  
  Add the visualization of joint angles.

## [1.0.0]

- 实现了基本的URDF显示功能
  
  Implemented basic URDF display functionality

- 可以实现visual和/或collision的显示
  
  Achieve visual and/or collision display

- 可视化joint和link坐标系
  
  Achieve joint frame and/or link frame display

- 鼠标悬浮时显示joint名称
  
  Display the joint name when hovering the mouse

- 启用了关节的拖动控制
  
  Joint drag control enabled

- 实现了Xacro解析
  
  Implemented Xacro parsing
