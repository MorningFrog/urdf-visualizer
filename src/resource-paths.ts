import * as vscode from "vscode";

const drivePath = /^[a-z]:[\\/]/i;
const uriScheme = /^[a-z][a-z\d+.-]*:/i;

function fromPath(value: string, base: vscode.Uri): vscode.Uri {
    if (drivePath.test(value)) {
        const native = vscode.Uri.file(value.replace(/\\/g, "/"));
        return base.scheme === "vscode-remote" ? base.with({ path: native.path }) : native;
    }
    if (/^(?:\\\\|\/\/)/.test(value)) return vscode.Uri.file(value.replace(/\\/g, "/"));
    if (uriScheme.test(value)) return vscode.Uri.parse(value, true);
    const normalized = value.replace(/\\/g, "/");
    return normalized.startsWith("/")
        ? vscode.Uri.joinPath(base.with({ path: "/", query: "", fragment: "" }), normalized)
        : vscode.Uri.joinPath(base, normalized);
}

/** Relative mappings belong to the root containing the preview document. */
export function resolvePackageRoots(
    mappings: Record<string, string>,
    directory: vscode.Uri,
    folder: vscode.WorkspaceFolder | undefined,
    folders: readonly vscode.WorkspaceFolder[] = []
): Map<string, vscode.Uri> {
    const roots = new Map<string, vscode.Uri>();
    for (const [name, mapping] of Object.entries(mappings)) {
        if (typeof mapping !== "string" || !mapping.trim()) {
            throw new Error(`Invalid directory for package "${name}".`);
        }
        let base = folder?.uri ?? directory;
        const expanded = mapping.replace(/\$\{(workspaceFolder(?::[^}]+)?|env:[^}]+)\}/g, (_, variable: string) => {
            if (variable.startsWith("env:")) {
                const value = process.env[variable.slice(4)];
                if (value === undefined) throw new Error(`Undefined ${variable} in package "${name}".`);
                return value;
            }
            const selected = variable === "workspaceFolder" ? folder
                : folders.find(candidate => candidate.name === variable.slice("workspaceFolder:".length));
            if (!selected) throw new Error(`Unknown ${variable} in package "${name}".`);
            base = selected.uri;
            return selected.uri.path;
        });
        roots.set(name, fromPath(expanded, base));
    }
    return roots;
}

function decodePath(value: string): string {
    // Keep a literal percent sign in native paths, accept URI-escaped filenames.
    return value.split("/").map(part => {
        try { return decodeURIComponent(part); } catch { return part; }
    }).join("/");
}

/** Convert the URDF reference before urdf-loader can prepend its workingPath. */
export function resolveResource(
    reference: string, directory: vscode.Uri, packages: Map<string, vscode.Uri>,
    asWebviewUri: (uri: vscode.Uri) => vscode.Uri
): string | undefined {
    if (/^(?:https?:|data:|blob:)/i.test(reference)) return reference;
    const value = reference.replace(/\\/g, "/");
    // $(find pkg) on Windows can expand file://$(find pkg) into file://C:/...
    const fileDrive = /^file:\/\/([a-z]:\/.*)$/i.exec(value);
    if (fileDrive) return asWebviewUri(fromPath(decodePath(fileDrive[1]), directory)).toString();
    const match = /^package:\/\/([^/]+)\/(.*)$/.exec(value);
    if (match) {
        const root = packages.get(match[1]);
        return root && asWebviewUri(vscode.Uri.joinPath(root, decodePath(match[2]))).toString();
    }
    const uri = uriScheme.test(value) && !drivePath.test(value)
        ? vscode.Uri.parse(value, true)
        : fromPath(decodePath(value), directory);
    return asWebviewUri(uri).toString();
}
