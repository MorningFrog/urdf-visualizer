import * as assert from "assert";
import * as vscode from "vscode";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { createXacroParser } from "../xacro-parser-instance";
import { registerPreview } from "../extension";
import { resolvePackageRoots, resolveResource } from "../resource-paths";
import { preparePreview } from "../prepare-preview";

suite("Preview resources and lifecycle", () => {
    const uri = vscode.Uri.parse;
    const folder = (name: string, location: string, index: number) => ({ name, uri: uri(location), index });
    const first = folder("first.[0]", "memory://work/one", 0);
    const second = folder("second", "memory://work/two", 1);
    const directory = vscode.Uri.joinPath(second.uri, "models");
    const identity = (u: vscode.Uri) => u;

    test("resolves folder names literally and preserves provider, authority and filename", () => {
        const key = "URDF_VISUALIZER_TEST_PATH";
        const previous = process.env[key];
        try {
            process.env[key] = "links/robot";
            const roots = resolvePackageRoots({
                own: "${workspaceFolder}/机械 臂/#1",
                named: "${workspaceFolder:first.[0]}/other",
                env: "${env:URDF_VISUALIZER_TEST_PATH}",
                relative: "a\\b", absolute: "/assets", drive: "C:\\Models\\A B",
                provider: "custom://other/encoded%20path",
            }, directory, second, [first, second]);
            assert.equal(roots.get("own")?.path, "/two/机械 臂/#1");
            assert.equal(roots.get("named")?.toString(), "memory://work/one/other");
            assert.equal(roots.get("env")?.path, "/two/links/robot");
            assert.equal(roots.get("relative")?.path, "/two/a/b");
            assert.equal(roots.get("absolute")?.toString(), "memory://work/assets");
            assert.match(roots.get("drive")!.path, /^\/[cC]:\/Models\/A B$/);
            assert.equal(roots.get("provider")?.toString(), "custom://other/encoded%20path");
            const resolve = (input: string) => resolveResource(input, directory, roots, identity);
            assert.equal(uri(resolve("package://own/a%20b.stl")!).path, "/two/机械 臂/#1/a b.stl");
            assert.equal(uri(resolve("../纹 理/%25.stl")!).path, "/two/纹 理/%.stl");
            assert.equal(resolve("package://missing/a.stl"), undefined);
            assert.equal(resolve("data:image/png;base64,AA=="), "data:image/png;base64,AA==");
            assert.equal(resolve("https://example.org/a.glb?v=2"), "https://example.org/a.glb?v=2");
            assert.equal(uri(resolve("file:///c%3A/test%20robot.stl")!).path.toLowerCase(), "/c:/test robot.stl");
            assert.equal(uri(resolve("file://C:/test%20robot.stl")!).path.toLowerCase(), "/c:/test robot.stl");
            assert.equal(uri(resolve("//server/share/a.stl")!).authority, "server");
            assert.equal(uri(resolve("custom://other/path%20name")!).authority, "other");
            assert.throws(() => resolvePackageRoots({ p: "${workspaceFolder:absent}" }, directory, second, [first, second]), /absent/);
        } finally {
            if (previous === undefined) delete process.env[key];
            else process.env[key] = previous;
        }
    });

    test("resolves identical XML in each directory and scopes ROS 2 joint initial values", () => {
        const text = `<robot name='arm'><material name='paint'><texture filename='纹 理.png'/></material>
            <link name='base'><visual><geometry><mesh filename='same%20mesh.stl'/></geometry></visual>
            <collision><geometry><!-- generator placeholder --></geometry></collision></link>
            <ros2_control><joint name='a'><state_interface name='position'/>
            <state_interface name='velocity'><param name='initial_value'>9</param></state_interface></joint>
            <joint name='b'><state_interface name='position'><param name='initial_value'>0.25</param></state_interface></joint></ros2_control>
            <gazebo sdf:version="1"><mesh filename='package://ignored/test'/></gazebo></robot>`;
        for (const root of [first, second]) {
            const seen: string[] = [];
            const output = preparePreview(text, root.uri, new Map(), u => { seen.push(u.path); return u; });
            assert.deepStrictEqual(seen.sort(), [root.uri.path + "/same mesh.stl", root.uri.path + "/纹 理.png"].sort());
            assert.deepStrictEqual({ ...output.initialJointValues }, { b: 0.25 });
            assert.deepStrictEqual(output.missingPackages, []);
            assert.doesNotMatch(output.urdfText, /<collision|<gazebo/);
        }
        for (const bad of ["", "<robot><link></robot>", "<other/>"]) {
            assert.throws(() => preparePreview(bad, directory, new Map(), identity));
        }
    });

    test("keeps include, package and YAML contexts isolated with symlinked package roots", async () => {
        const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "urdf-packages-"));
        try {
            const tasks = ["left", "right"].map(name => {
                const root = path.join(temporary, name);
                fs.mkdirSync(root);
                const alias = path.join(temporary, `${name} linked`);
                fs.symlinkSync(root, alias, process.platform === "win32" ? "junction" : "dir");
                fs.writeFileSync(path.join(root, "配置.yaml"), `name: ${name}`);
                const parser = createXacroParser([root]);
                parser.workingPath = alias;
                parser.rospackCommands = { find: () => alias };
                let release!: () => void;
                const gate = new Promise<void>(resolve => { release = resolve; });
                parser.getFileContents = async file => {
                    assert.equal(path.normalize(file), path.join(alias, "child.xacro"));
                    await gate;
                    return `<robot xmlns:xacro="http://ros.org/wiki/xacro"><xacro:property name="cfg" value="\${xacro.load_yaml('配置.yaml')}"/><link name="\${cfg.name}"/></robot>`;
                };
                const result = parser.parse('<robot xmlns:xacro="http://ros.org/wiki/xacro"><xacro:include filename="$(find pkg)/child.xacro"/></robot>');
                return { result, release };
            });
            for (const [i, name] of [[1, "right"], [0, "left"]] as const) {
                tasks[i].release();
                const doc = await tasks[i].result;
                assert.equal(doc.getElementsByTagName("link")[0].getAttribute("name"), name);
            }
        } finally {
            fs.rmSync(temporary, { recursive: true, force: true });
        }
    });

    test("gates delayed includes, errors and acknowledgements across switches, locks, hide and reopen", async () => {
        // Drive the real command and VS Code event handlers. The file provider releases reads on demand.
        const context = { extensionUri: vscode.Uri.file(vscode.extensions.getExtension("morningfrog.urdf-visualizer")!.extensionPath),
            subscriptions: [] } as unknown as vscode.ExtensionContext;
        const events: Record<string, Function> = {};
        const on = (name: string) => (listener: Function) => { events[name] = listener; };
        const documents = (path: string, text: string) => ({
            uri: vscode.Uri.joinPath(directory, path), fileName: path, getText: () => text,
        });
        const simple = '<robot name="fast"><link name="base"/></robot>';
        const slow = documents("slow.xacro", '<robot xmlns:xacro="http://ros.org/wiki/xacro"><xacro:include filename="child.xacro"/></robot>');
        const fast = documents("fast.urdf", simple);
        let editor = { document: slow };
        const messages: Array<{type: string; requestId: number; filename?: string}> = [];
        const errors: string[] = [];
        let release: (value: Buffer) => void;
        let reject: (error: Error) => void;
        const tick = () => new Promise(resolve => setImmediate(resolve));
        const panels: ReturnType<typeof createPanel>[] = [];
        function createPanel() {
            const listeners: Record<string, Function> = {};
            const panel = {
                title: "Preview", visible: true, listeners,
                reveal() { this.visible = true; },
                onDidDispose: (fn: Function) => { listeners.dispose = fn; },
                onDidChangeViewState: (fn: Function) => { listeners.view = fn; },
                webview: { html: "", options: {}, asWebviewUri: identity,
                    onDidReceiveMessage: (fn: Function) => { listeners.receive = fn; },
                    postMessage: async (msg: typeof messages[number]) => { messages.push(msg); return true; } },
            };
            return panel;
        }
        const api = {
            commands: { registerCommand: (_: string, fn: Function) => { events.command = fn; } },
            window: { get activeTextEditor() { return editor; }, createWebviewPanel: () => { const panel = createPanel(); panels.push(panel); return panel; },
                onDidChangeActiveTextEditor: on("switch"), showErrorMessage: (msg: string) => { errors.push(msg); } },
            workspace: { getConfiguration: () => ({ get: (_: string, fallback: unknown) => fallback }),
                workspaceFolders: [first, second], getWorkspaceFolder: () => second,
                fs: { readFile: () => new Promise<Buffer>((ok, fail) => { release = ok; reject = fail; }) },
                onDidSaveTextDocument: on("save"), onDidChangeConfiguration: on("config"), onDidChangeWorkspaceFolders: on("folders") },
        };
        registerPreview(Object.assign(context, { extensionPath: context.extensionUri.fsPath }), api as unknown as Parameters<typeof registerPreview>[1]);
        events.command();
        const panel = panels[0];
        const receive = panel.listeners.receive;
        const latest = () => messages.filter(m => m.type === "previewStart").slice(-1)[0].requestId;
        receive({ type: "webviewReady" });
        await tick();
        const stale = latest();
        editor = { document: fast };
        events.command();
        const committed = latest();
        receive({ type: "previewLoaded", requestId: committed });
        receive({ type: "error", requestId: stale, message: "stale diagnostic" });
        receive({ type: "previewLoaded", requestId: stale });
        release!(Buffer.from(simple));
        await tick();
        assert.equal(panel.title, "fast.urdf Preview");
        assert.ok(!messages.some(m => m.type === "urdf" && m.requestId === stale));
        // Reload the Webview while a newer target is invalid, then retry it after restoring the last good snapshot.
        const invalid = documents("invalid.urdf", "<bad/>");
        events.save(invalid);
        assert.equal(errors.length, 1);
        receive({ type: "webviewReady" });
        assert.equal(messages[messages.length - 1].filename, "fast.urdf");
        receive({ type: "previewLoaded", requestId: latest() });
        assert.equal(errors.length, 2);
        errors.length = 0;
        events.command();
        receive({ type: "previewLoaded", requestId: latest() });
        receive({ type: "toggleLockToPreviewedFile" });
        events.switch({ document: slow });
        events.save(slow);
        assert.equal(messages[messages.length - 1].filename, "fast.urdf");
        receive({ type: "toggleLockToPreviewedFile" });
        events.switch({ document: slow });
        await tick();
        panel.visible = false;
        panel.listeners.view();
        events.save(fast);
        reject!(new Error("obsolete include"));
        await tick();
        assert.deepStrictEqual(errors, []);
        panel.visible = true;
        panel.listeners.view();
        assert.equal(messages[messages.length - 1].filename, "fast.urdf");
        events.switch({ document: slow });
        await tick();
        const closing = latest();
        panel.listeners.dispose();
        events.command();
        panels[1].listeners.receive({ type: "webviewReady" });
        release!(Buffer.from(simple));
        await tick();
        receive({ type: "error", requestId: latest(), message: "closed panel" });
        assert.deepStrictEqual(errors, []);
        assert.ok(!messages.some(m => m.type === "urdf" && m.requestId === closing));
        assert.equal(messages[messages.length - 1].filename, "fast.urdf");
    });
});
