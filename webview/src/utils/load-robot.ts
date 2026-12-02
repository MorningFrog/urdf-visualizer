import { LoadingManager, Mesh, MeshPhongMaterial, type Object3D } from "three";
import { ColladaLoader } from "three/examples/jsm/loaders/ColladaLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";
import URDFLoader from "urdf-loader";
import { instantiateMesh } from "./mesh-materials";
import { parseUrdfWithCapsules } from "./parse-urdf";

async function loadTemplate(url: string, extension: string, manager: LoadingManager): Promise<Object3D> {
    switch (extension) {
        case "glb":
        case "gltf": return (await new GLTFLoader(manager).loadAsync(url)).scene;
        case "dae": {
            const result = await new ColladaLoader(manager).loadAsync(url);
            if (!result) throw new Error(`Empty Collada file: ${url}`);
            return result.scene;
        }
        case "obj": return new OBJLoader(manager).loadAsync(url);
        case "stl": return new Mesh(await new STLLoader(manager).loadAsync(url), new MeshPhongMaterial());
        default: throw new Error(`Unsupported mesh format: ${url}`);
    }
}

/** Build off-scene. Each invocation owns its loader, diagnostics and mesh callbacks. */
export async function loadRobot(text: string, cache: Map<string, Object3D>, cacheEnabled: () => boolean,
    current: () => boolean, report: (error: string) => void) {
    const manager = new LoadingManager();
    const loader = new URDFLoader(manager);
    loader.parseCollision = true;
    loader.packages = Object.create(null);
    const pending: Promise<void>[] = [];
    const templates = new Map<string, Promise<Object3D>>();
    const failed = new Set<string>();
    const reportResource = (url: string, reason?: unknown) => {
        if (!current() || failed.has(url)) return;
        failed.add(url);
        report(`Could not load ${url}${reason ? `: ${reason}` : ""}`);
    };
    manager.onError = url => reportResource(url);
    let resourcesReady!: () => void;
    const resources = new Promise<void>(resolve => { resourcesReady = resolve; });
    manager.onLoad = resourcesReady;
    // Include directly referenced textures and any subresources registered during parsing.
    manager.itemStart("urdf");
    loader.loadMeshCb = (url, manager, material, complete) => {
        const extension = url.split(/[?#]/, 1)[0].split(".").pop()?.toLowerCase() ?? "";
        const cached = cacheEnabled() && cache.get(url);
        const attach = (template: Object3D) => complete(instantiateMesh(template, material, extension === "obj" || extension === "stl"));
        if (cached) {
            attach(cached);
            return;
        }
        let template = templates.get(url);
        if (!template) {
            template = loadTemplate(url, extension, manager);
            templates.set(url, template);
        }
        pending.push(template.then(mesh => {
            if (!current()) return;
            if (cacheEnabled()) cache.set(url, mesh);
            attach(mesh);
        }).catch(error => reportResource(url, error)));
    };
    const robot = parseUrdfWithCapsules(loader, text);
    manager.itemEnd("urdf");
    await Promise.all([...pending, resources]);
    return robot;
}
