# Debug URDF Visualizer in VS Code

1. Open the repository root in VS Code. Select Node.js 22 and run `npm run ci:install` in the integrated terminal.
2. Select **Run Extension** in **Run and Debug**, then press **F5**. Its pre-launch task runs `npm run watch`, which rebuilds the extension bundle and Webview assets when their sources change.
3. In the new **Extension Development Host** window, open `scripts/fixtures/capsules.urdf` from the checkout. Run **URDF Visualizer: Preview URDF/Xacro** in the Command Palette. The panel should show a blue capsule and the title **capsules.urdf Preview**. Enable collision geometry in the viewer to inspect the collision shape. [Test model](scripts/fixtures/capsules.urdf)
4. To debug a save or file switch, set a breakpoint in the original VS Code window, inside the `preview` function in `src/extension.ts`. Trigger the action in the development host and inspect the document URI and request ID. After a rebuild, run **Developer: Reload Window** in the development host and reopen the preview to load the new bundles. [Extension entry point](src/extension.ts)

For renderer and measurement code, use the Webview guide. For stable and minimum-version tests, use the repository development guide. [Webview guide](webview/README.md) · [Build and test commands](DEVELOPING.md)
