# URDF Visualizer Webview

The preview runs inside a VS Code Webview. Vue 3 manages the controls and settings, and Three.js renders the robot, coordinate frames and measurement overlays. Vite builds the frontend into `webview/dist/`, which ships in the VSIX.

## Run and test

Run these commands from the **repository root** after `npm run ci:install`.

| Command | Use |
| --- | --- |
| `npm run webview:typecheck` | Check TypeScript and Vue components with `vue-tsc`. |
| `npm run webview:build` | Build the frontend bundle with Vite. |
| `npm run webview:watch` | Rebuild frontend assets as you edit. The **Run Extension** launch configuration already watches both the extension and frontend. |

Use **F5** at the repository root to exercise the actual preview. The frontend expects VS Code to provide `acquireVsCodeApi()` and send initialization and model messages. For standalone browser regression tests, `scripts/check-webview.cjs` starts Vite, supplies the VS Code API stub and drives Chromium with Playwright. [Debugging](../vsc-extension-quickstart.md) · [Browser test setup](../DEVELOPING.md)

## Follow a model from message to screen

1. The message listener announces `webviewReady` and mounts the Vue app on `init`. On `previewStart`, the preview store records the request ID. It accepts the matching `urdf` payload once. [Message listener](src/modules/vscode-message-listen.ts) · [Preview store](src/stores/preview.ts)
2. The model loader parses the URDF, loads meshes off-scene and shares repeated mesh references within a request. The host has already converted mesh and texture paths to Webview URIs. [Model loader](src/utils/load-robot.ts) · [Host resource resolver](../src/resource-paths.ts)
3. When the model is ready, the URDF module checks that the request is still current, restores per-document state and swaps the displayed robot. It sends `previewLoaded` so the host can update the panel title. [URDF module](src/modules/module-urdf.vue)
4. Model updates, settings and interaction schedule a redraw. Multiple changes can share an animation frame. [Viewer](src/views/MainView.vue)

## Measurement

The measurement controller handles surface picking, point order, completion and labels. Area measurements triangulate the selected boundary, then use the same triangles for the fill and the numeric result. The geometry tests cover concave outlines, reversed winding, rotations, scaling and degenerate inputs. [Controller](src/modules/measure-controller.ts) · [Polygon geometry](src/utils/polygon.ts) · [Geometry tests](../scripts/polygon.test.cjs)
