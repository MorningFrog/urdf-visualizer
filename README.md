![URDF Visualizer banner](media/images/URDF-Visualizer-banner.jpg)

# URDF Visualizer

English · [简体中文](README_zh-CN.md)

Preview URDF and Xacro robots in VS Code. Move a joint, inspect a link’s collision or inertia geometry, and measure points directly on the model. The interface supports English and Simplified Chinese.

## Open a preview

1. In VS Code 1.70 or later, open **Extensions**, search for **URDF Visualizer** (`morningfrog.urdf-visualizer`), and install it. If you have a release `.vsix`, choose **Extensions → … → Install from VSIX…**. [Marketplace](https://marketplace.visualstudio.com/items?itemName=MorningFrog.urdf-visualizer) · [Release packages](https://github.com/MorningFrog/urdf-visualizer/releases)
2. Open the workspace folder containing your model and select its `.urdf` or top-level `.xacro` file. You can also open a standalone URDF that uses primitives or meshes beside the file.
3. Run **URDF Visualizer: Preview URDF/Xacro** from the Command Palette, or click the eye icon in the editor toolbar. The preview opens beside the editor.

![5.3.0 screen recording at 2× speed. Open the LEAP Hand preview, bend a finger with the joint sliders, inspect collision geometry, reset the joints and orbit the camera.](media/images/demonstration.gif)

## Resolve packages and meshes

For `package://` references or Xacro’s `$(find …)`, map each ROS package name to its package directory in the owning workspace folder’s `.vscode/settings.json`. For example, if the workspace contains `src/arm_description/meshes/base.stl`, use this mapping:

```json
{
  "urdf-visualizer.packages": {
    "arm_description": "src/arm_description"
  }
}
```

The mesh reference is then `package://arm_description/meshes/base.stl`. A plain relative mesh reference such as `meshes/base.stl` resolves from the previewed document’s directory. Supported mesh formats are STL, OBJ, DAE, glTF and GLB.

| Package mapping value | Directory used |
| --- | --- |
| `src/arm_description` | Relative to the workspace folder containing the previewed document. For a document outside a workspace folder, relative mappings use its directory. |
| `${workspaceFolder}/src/arm_description` | Explicitly uses the document’s workspace folder. |
| `${workspaceFolder:shared}/tools` | Uses the root named `shared` in a multi-root workspace. |
| `${env:ROBOT_ASSETS}/arm_description` | Uses an environment variable available to the extension host. |
| An absolute path | Uses that package directory, including a directory outside the workspace. |

Xacro supports includes, scoped and lazy properties, and `xacro.load_yaml()`. A relative YAML path uses the directory of the Xacro expression. The resolved YAML file must be inside a workspace folder on the extension host filesystem. For ROS 2 models, a joint’s position `state_interface` can supply an `initial_value` in radians or metres.

## Inspect and reload

| Task | Action |
| --- | --- |
| Move the camera | Left-drag on the background to orbit, right-drag to pan, and scroll to zoom. |
| Move a joint | Drag a link attached to a movable joint, or use the joint slider. |
| Inspect geometry | Toggle visual, collision or inertia geometry and coordinate frames. Use the link tree to toggle a branch, or the flat list to toggle a single link. |
| Edit an included Xacro | Open the top-level Xacro preview and click the lock beside its filename. With reload on save enabled, saving a child Xacro refreshes the locked model. |
| Refresh or switch explicitly | **Reload** refreshes the current preview target. To preview another file, select it in the editor and run the preview command again. |

While a replacement loads, the last valid model stays visible. If parsing fails, read the error for the requested file. The preview title still identifies the displayed model. A missing package diagnostic names the mapping to add.

## Measure on the model

Choose a measurement tool in the preview, then click points on the model surface.

| Tool | Points to select |
| --- | --- |
| Coordinates | Click each point you want to inspect. Its coordinates stay visible alongside the earlier labels. |
| Distance | Click A, B and C in order to see the lengths of A–B and B–C together. Click another point to add a segment. |
| Angle | Click three points with the vertex second. The third click completes the angle. |
| Area | Click at least three vertices in boundary order, then press **Enter** to close the outline. |

**Enter** or a double-click completes a measurement with enough points. **Esc** exits the tool. Change length units, angle units or label precision in the preview settings. Area uses the square of the selected length unit.

Concave outlines work in any plane. For noncoplanar points, the value is the area of the displayed triangles. Choose a boundary without self-intersections for a defined result.

![5.3.0 screen recording at 2× speed. Read three coordinate labels on the hand. Pick the same three points to measure two connected segments, then measure an angle and a concave area.](media/images/measure.gif)

## Configure defaults

In VS Code Settings, search for `@ext:morningfrog.urdf-visualizer`. In `settings.json`, prefix every key below with `urdf-visualizer.`.

| Setting | Default | Effect |
| --- | --- | --- |
| `renderOnSave` | `true` | Reload when a URDF or Xacro is saved. |
| `reRenderWhenSwitchFile` | `true` | Follow the active URDF or Xacro when the preview is unlocked. |
| `cacheCameraView` | `true` | Restore the camera when returning to a file. |
| `cacheJointValues` | `false` | Restore edited joint values when returning to a file. |
| `cacheMesh` | `true` | Reuse loaded meshes across previews in the panel. |
| `backgroundColor` | `"#cccccc"` | Set the viewer background. |
| `showTips` | `true` | Show mouse and keyboard hints. |
| `highlightJointWhenHover` / `highlightLinkWhenHover` | `true` / `false` | Highlight the corresponding frame on hover. |

Use the following prefixes for the initial appearance of a preview. You can adjust these options in the viewer as you work.

| Prefix after `urdf-visualizer.` | Group | Settings |
| --- | --- | --- |
| `default.` | Geometry | `showVisual`, `showCollision`, `showInertia`, `showInertiaWhenHover`, `collisionColor`, `inertiaColor` |
| `default.` | Frames | `showWorldFrame`, `showJointFrames`, `showLinkFrames`, `jointFrameSize`, `linkFrameSize` |
| `default.` | Units | `lengthUnit` (`meter`, `centimeter`, `millimeter`) and `angleUnit` (`degree`, `radian`) |
| `default.measurement.` | Labels and styles | `precision`, `useSciNotation`, `labelSize`, `labelColor`, `lineThickness`, `lineColor`, `pointSize`, `pointColor`, `surfaceColor` |

## What changed in 5.3.0

- **Fixed** Stale previews after rapid saves or file switches, incorrect package paths in multi-root workspaces, and incorrect concave polygon areas.
- **Added** New recordings show joint controls, multiple coordinate labels and consecutive segment lengths.
- **Improved** Idle scenes stop redrawing. Repeated mesh references share a load, and replaced models release GPU resources.

[Full changelog](CHANGELOG.md) · [Development and testing](DEVELOPING.md)
