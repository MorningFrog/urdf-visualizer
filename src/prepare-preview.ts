import { DOMParser, XMLSerializer, onWarningStopParsing, type Document, type Element } from "@xmldom/xmldom";
import * as vscode from "vscode";
import { resolveResource } from "./resource-paths";

function children(node: Element, name: string) {
    return Array.from(node.children).filter(child => child.tagName === name);
}

function parseDocument(source: string) {
    const parser = new DOMParser({ onError: onWarningStopParsing });
    try {
        return parser.parseFromString(source, "application/xml");
    } catch (error) {
        // Some ROS exporters omit simulator namespace bindings inside discarded Gazebo extensions.
        if (!String(error).includes("NamespaceError") || !source.includes("<gazebo")) throw error;
        const repaired = source.replace(/<gazebo(?=[\s/>])((?:[^'"<>]|"[^"]*"|'[^']*')*)>/g, (tag, attributes: string) => {
            const bindings = ["sdf", "ignition"].filter(prefix => !new RegExp(`\\sxmlns:${prefix}\\s*=`).test(attributes))
                .map(prefix => ` xmlns:${prefix}="urn:gazebo:${prefix}"`).join("");
            return tag.replace("<gazebo", "<gazebo" + bindings);
        });
        return parser.parseFromString(repaired, "application/xml");
    }
}

/** Prepare only the standard URDF elements consumed by the renderer. */
export function preparePreview(
    source: string | Document, directory: vscode.Uri, packages: Map<string, vscode.Uri>,
    asWebviewUri: (uri: vscode.Uri) => vscode.Uri
) {
    const xml = typeof source === "string"
        ? parseDocument(source)
        : source;
    const robot = xml.documentElement;
    if (robot?.tagName !== "robot") throw new Error("Expected a <robot> root element.");
    for (const gazebo of Array.from(robot.getElementsByTagName("gazebo"))) gazebo.parentNode?.removeChild(gazebo);

    const missing = new Set<string>();
    const rewrite = (node: Element) => {
        const value = node.getAttribute("filename");
        if (!value) return;
        const resolved = resolveResource(value, directory, packages, asWebviewUri);
        if (resolved !== undefined) node.setAttribute("filename", resolved);
        else {
            missing.add(value.slice("package://".length).split("/")[0]);
            node.parentNode?.removeChild(node);
        }
    };
    const materials = children(robot, "material");
    for (const link of children(robot, "link")) {
        for (const part of [...children(link, "visual"), ...children(link, "collision")]) {
            const geometry = children(part, "geometry")[0];
            if (geometry) children(geometry, "mesh").forEach(rewrite);
            if (geometry && !geometry.children.length) {
                link.removeChild(part);
                continue;
            }
            materials.push(...children(part, "material"));
        }
    }
    for (const material of materials) children(material, "texture").forEach(rewrite);

    const initialJointValues: Record<string, number> = Object.create(null);
    for (const control of children(robot, "ros2_control")) {
        for (const joint of children(control, "joint")) {
            const position = children(joint, "state_interface").find(el => el.getAttribute("name") === "position");
            const value = position && children(position, "param").find(el => el.getAttribute("name") === "initial_value")?.textContent?.trim();
            const name = joint.getAttribute("name");
            if (name && value && Number.isFinite(Number(value))) initialJointValues[name] = Number(value);
        }
    }
    return { urdfText: new XMLSerializer().serializeToString(robot, { requireWellFormed: true }),
        initialJointValues, missingPackages: [...missing] };
}
