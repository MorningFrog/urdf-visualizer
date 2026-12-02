import * as path from "path";
import * as vscode from "vscode";
import { getWebviewContent, isUrdfOrXacroFile, isXacroFile } from "./extension-utils";
import localize, { localizeInstance } from "./localize";
import { createXacroParser } from "./xacro-parser-instance";
import { resolvePackageRoots } from "./resource-paths";
import type { PreviewModel } from "./preview-message";
import { preparePreview } from "./prepare-preview";

interface WebviewVscodeSettingsPayload {
    cacheMesh?: boolean;
    showTips?: boolean;
    highlightJointWhenHover?: boolean;
    highlightLinkWhenHover?: boolean;
    cacheCameraView?: boolean;
    cacheJointValues?: boolean;
    lockToPreviewedFile?: boolean;
}

interface WebviewVisualSettingsPayload {
    showVisual?: boolean;
    showCollision?: boolean;
    showInertia?: boolean;
    showInertiaWhenHover?: boolean;
    showWorldFrame?: boolean;
    showJointFrames?: boolean;
    showLinkFrames?: boolean;
    jointFrameSize?: number;
    linkFrameSize?: number;
    lengthUnit?: string;
    angleUnit?: string;
    collisionColor?: string;
    inertiaColor?: string;
    backgroundColor?: string;
}

interface WebviewMeasureSettingsPayload {
    precision?: number;
    useSciNotation?: boolean;
    labelSize?: number;
    lineColor?: string;
    lineThickness?: number;
    pointColor?: string;
    pointSize?: number;
    surfaceColor?: string;
    labelColor?: string;
}

interface WebviewSettingsPayload {
    vscodeSettings: WebviewVscodeSettingsPayload;
    visualSettings: WebviewVisualSettingsPayload;
    measureSettings: WebviewMeasureSettingsPayload;
}

const webviewSettingSections = [
    "cacheMesh",
    "showTips",
    "highlightJointWhenHover",
    "highlightLinkWhenHover",
    "cacheCameraView",
    "cacheJointValues",
    "default.showVisual",
    "default.showCollision",
    "default.showInertia",
    "default.showInertiaWhenHover",
    "default.showWorldFrame",
    "default.showJointFrames",
    "default.showLinkFrames",
    "default.jointFrameSize",
    "default.linkFrameSize",
    "default.lengthUnit",
    "default.angleUnit",
    "default.collisionColor",
    "default.inertiaColor",
    "backgroundColor",
    "default.measurement.precision",
    "default.measurement.useSciNotation",
    "default.measurement.labelSize",
    "default.measurement.labelColor",
    "default.measurement.lineColor",
    "default.measurement.lineThickness",
    "default.measurement.pointColor",
    "default.measurement.pointSize",
    "default.measurement.surfaceColor",
] as const;

function getWebviewSettingsPayload(
    config: vscode.WorkspaceConfiguration
): WebviewSettingsPayload {
    return {
        vscodeSettings: {
            cacheMesh: config.get<boolean>("cacheMesh"),
            showTips: config.get<boolean>("showTips"),
            highlightJointWhenHover: config.get<boolean>(
                "highlightJointWhenHover"
            ),
            highlightLinkWhenHover: config.get<boolean>(
                "highlightLinkWhenHover"
            ),
            cacheCameraView: config.get<boolean>(
                "cacheCameraView"
            ),
            cacheJointValues: config.get<boolean>(
                "cacheJointValues"
            ),
        },
        visualSettings: {
            showVisual: config.get<boolean>("default.showVisual"),
            showCollision: config.get<boolean>("default.showCollision"),
            showInertia: config.get<boolean>("default.showInertia"),
            showInertiaWhenHover: config.get<boolean>(
                "default.showInertiaWhenHover"
            ),
            showWorldFrame: config.get<boolean>("default.showWorldFrame"),
            showJointFrames: config.get<boolean>("default.showJointFrames"),
            showLinkFrames: config.get<boolean>("default.showLinkFrames"),
            jointFrameSize: config.get<number>("default.jointFrameSize"),
            linkFrameSize: config.get<number>("default.linkFrameSize"),
            lengthUnit: config.get<string>("default.lengthUnit"),
            angleUnit: config.get<string>("default.angleUnit"),
            collisionColor: config.get<string>("default.collisionColor"),
            inertiaColor: config.get<string>("default.inertiaColor"),
            backgroundColor: config.get<string>("backgroundColor"),
        },
        measureSettings: {
            precision: config.get<number>("default.measurement.precision"),
            useSciNotation: config.get<boolean>(
                "default.measurement.useSciNotation"
            ),
            labelSize: config.get<number>("default.measurement.labelSize"),
            labelColor: config.get<string>("default.measurement.labelColor"),
            lineColor: config.get<string>("default.measurement.lineColor"),
            lineThickness: config.get<number>(
                "default.measurement.lineThickness"
            ),
            pointColor: config.get<string>("default.measurement.pointColor"),
            pointSize: config.get<number>("default.measurement.pointSize"),
            surfaceColor: config.get<string>("default.measurement.surfaceColor"),
        },
    };
}

export function activate(context: vscode.ExtensionContext) {
    registerPreview(context, vscode);
}

export function registerPreview(context: vscode.ExtensionContext, api: Pick<typeof vscode, "commands" | "window" | "workspace">) {
    let panel: vscode.WebviewPanel | undefined;
    let target: vscode.TextDocument | undefined;
    type Snapshot = { document: vscode.TextDocument; sourceVersion: number; model: PreviewModel; roots: vscode.Uri[] };
    let submitted: Snapshot | undefined;
    let displayed: Snapshot | undefined;
    let retryAfterRestore = false;
    let locked: vscode.TextDocument | undefined;
    let version = 0;
    let committedVersion = 0;
    let ready = false;
    let needsReplay = false;
    const promptedMissingPackages = new Set<string>();
    const configFor = (document = target) => api.workspace.getConfiguration("urdf-visualizer", document?.uri);

    function postLockState() {
        void panel?.webview.postMessage({ type: "settings", vscodeSettings: { lockToPreviewedFile: !!locked } });
    }

    async function promptMissingPackages(packageNames: string[]) {
        const newMissingPackages = packageNames.filter(
            (packageName) => !promptedMissingPackages.has(packageName)
        );

        if (newMissingPackages.length === 0) {
            return;
        }

        newMissingPackages.forEach((packageName) =>
            promptedMissingPackages.add(packageName)
        );

        const openSettingsLabel = localize(
            "extension.message.packageMissing.openSettings"
        );
        const message =
            newMissingPackages.length === 1
                ? localize(
                      "extension.message.packageMissing.single",
                      `"${newMissingPackages[0]}"`
                  )
                : localize(
                      "extension.message.packageMissing.multiple",
                      newMissingPackages.map(name => `"${name}"`).join(", ")
                  );

        const selected = await api.window.showErrorMessage(
            message,
            openSettingsLabel
        );

        if (selected === openSettingsLabel) {
            await api.commands.executeCommand(
                "workbench.action.openSettings",
                "@id:urdf-visualizer.packages"
            );
        }
    }

    function sendModel(owner: vscode.WebviewPanel, snapshot: Snapshot) {
        submitted = snapshot;
        owner.webview.options = { enableScripts: true, localResourceRoots: snapshot.roots };
        return owner.webview.postMessage(snapshot.model);
    }

    async function preview(document: vscode.TextDocument, resetCamera = false) {
        target = document;
        submitted = undefined;
        retryAfterRestore = false;
        const requestId = ++version;
        const owner = panel;
        if (!owner || !ready || !owner.visible) {
            needsReplay = true;
            return;
        }
        needsReplay = false;
        const current = () => owner === panel && version === requestId;
        const filename = path.posix.basename(document.uri.path);
        void owner.webview.postMessage({ type: "previewStart", requestId });
        try {
            const directory = vscode.Uri.joinPath(document.uri, "..");
            const roots = resolvePackageRoots(configFor(document).get("packages", {}), directory,
                api.workspace.getWorkspaceFolder(document.uri), api.workspace.workspaceFolders);
            const sourceVersion = document.version;
            let source: Parameters<typeof preparePreview>[0] = document.getText();
            if (isXacroFile(document)) {
                // YAML expressions are synchronous and need real filesystem containment checks.
                const native = directory.scheme === "file" || directory.scheme === "vscode-remote";
                const workspaceRoots = (api.workspace.workspaceFolders ?? [])
                    .filter(f => native && f.uri.scheme === directory.scheme && f.uri.authority === directory.authority)
                    .map(f => f.uri.fsPath);
                const parser = createXacroParser(workspaceRoots);
                parser.workingPath = directory.fsPath;
                parser.rospackCommands = { find: name => {
                    const root = roots.get(name);
                    if (!root) throw new Error(`Package "${name}" not found`);
                    return root.scheme === directory.scheme && root.authority === directory.authority
                        ? root.fsPath : root.toString();
                } };
                parser.getFileContents = async filename => {
                    const pkg = /^package:\/\/([^/]+)\/(.*)$/.exec(filename);
                    let uri: vscode.Uri;
                    if (pkg) {
                        const root = roots.get(pkg[1]);
                        if (!root) throw new Error(`Package "${pkg[1]}" not found`);
                        uri = vscode.Uri.joinPath(root, pkg[2]);
                    } else if (/^[a-z][\w+.-]*:\/\//i.test(filename)) {
                        uri = vscode.Uri.parse(filename);
                    } else {
                        uri = directory.with({ path: vscode.Uri.file(filename).path });
                    }
                    return Buffer.from(await api.workspace.fs.readFile(uri)).toString("utf8");
                };
                source = await parser.parse(source);
            }
            if (!current()) return;
            const { missingPackages, ...model } = preparePreview(source, directory, roots, uri => owner.webview.asWebviewUri(uri));
            void promptMissingPackages(missingPackages);
            await sendModel(owner, {
                document, sourceVersion,
                roots: [context.extensionUri, directory, ...(api.workspace.workspaceFolders ?? []).map(f => f.uri), ...roots.values()],
                model: { type: "urdf", requestId, ...model, filename, modelUri: document.uri.toString(), reset_camera: resetCamera },
            });
        } catch (error) {
            if (current()) void api.window.showErrorMessage(`${filename}: ${error instanceof Error ? error.message : String(error)}`);
        }
    }

    function openPreview(resource?: vscode.Uri) {
        const editor = api.window.activeTextEditor;
        const document = resource ? api.workspace.textDocuments.find(doc => doc.uri.toString() === resource.toString()) : editor?.document;
        if (!document || !isUrdfOrXacroFile(document)) return;
        if (panel) {
            if (locked !== document) locked = undefined;
            target = document;
            panel.reveal(vscode.ViewColumn.Beside);
            postLockState();
            void preview(document, true);
            return;
        }
        target = document;
        const owner = api.window.createWebviewPanel("urdfVisualizer", "URDF/Xacro Preview", vscode.ViewColumn.Beside,
            { enableScripts: true, retainContextWhenHidden: true });
        panel = owner;
        owner.onDidDispose(() => {
            ++version;
            panel = undefined;
            target = locked = undefined;
            submitted = displayed = undefined;
            retryAfterRestore = false;
            needsReplay = ready = false;
        });
        owner.onDidChangeViewState(() => {
            if (!owner.visible && committedVersion !== version) {
                ++version;
                needsReplay = true;
            } else if (owner.visible && ready && needsReplay && target) {
                void preview(target, true);
            }
        });
        owner.webview.onDidReceiveMessage(message => {
            if (panel !== owner) return;
            if (message.type === "webviewReady" && target) {
                ready = true;
                const settings = getWebviewSettingsPayload(configFor());
                settings.vscodeSettings.lockToPreviewedFile = !!locked;
                void owner.webview.postMessage({ type: "init", i18n: localizeInstance.bundle, ...settings });
                if (displayed && owner.visible) {
                    // A fresh Webview has no scene to retain if the new target fails again.
                    retryAfterRestore = committedVersion !== version || target.version !== displayed.sourceVersion;
                    const requestId = ++version;
                    void owner.webview.postMessage({ type: "previewStart", requestId });
                    void sendModel(owner, { ...displayed, model: { ...displayed.model, requestId, reset_camera: true } });
                } else {
                    void preview(locked ?? target, true);
                }
            } else if (message.type === "getNewURDF" && target) {
                void preview(locked ?? target, true);
            } else if (message.type === "toggleLockToPreviewedFile") {
                locked = locked ? undefined : displayed?.document;
                if (locked && locked !== target) void preview(locked);
                postLockState();
            } else if (message.requestId === version && target) {
                if (message.type === "previewLoaded" && submitted?.model.requestId === version) {
                    committedVersion = version;
                    displayed = submitted;
                    owner.title = displayed.model.filename + " Preview";
                    if (retryAfterRestore) void preview(locked ?? target, true);
                } else if (message.type === "error") {
                    void api.window.showErrorMessage(message.message);
                }
            }
        });
        owner.iconPath = vscode.Uri.joinPath(context.extensionUri, "media", "icons", "URDF-Visualizer.png");
        owner.webview.html = getWebviewContent(context, owner) ?? "";
    }

    context.subscriptions.push(
        api.commands.registerCommand("urdf-visualizer.previewURDFXacro", openPreview),
        api.workspace.onDidSaveTextDocument(document => {
            if (panel && isUrdfOrXacroFile(document) && configFor(locked ?? document).get("renderOnSave", true)) {
                void preview(locked ?? document);
            }
        }),
        api.window.onDidChangeActiveTextEditor(editor => {
            if (panel && editor && !locked && editor.document !== target && isUrdfOrXacroFile(editor.document) &&
                configFor(editor.document).get("reRenderWhenSwitchFile", true)) void preview(editor.document, true);
        }),
        api.workspace.onDidChangeConfiguration(event => {
            if (!panel || !target) return;
            if (event.affectsConfiguration("urdf-visualizer.packages", target.uri)) {
                promptedMissingPackages.clear();
                void preview(target);
            }
            if (webviewSettingSections.some(key => event.affectsConfiguration(`urdf-visualizer.${key}`, target?.uri))) {
                void panel.webview.postMessage({ type: "settings", ...getWebviewSettingsPayload(configFor()) });
            }
        }),
        api.workspace.onDidChangeWorkspaceFolders(() => {
            if (panel && target) void preview(target);
        })
    );
}

export function deactivate() {}
