<script setup lang="ts">
import { markRaw, ref, watch } from 'vue';

import {
    BaseAxesHelper,
    JointAxesHelper,
    LinkAxesHelper,
    markAsFrameHelper,
} from '@/utils/custom-axes';
import { computeEquivalentInertiaBox } from '@/utils/inertia-tools';
import { instantiateMesh } from '@/utils/mesh-materials';
import { computeRobotBounds } from '@/utils/threejs-tools';
import * as THREE from 'three';
import type {
    URDFJoint,
    URDFLink,
    URDFRobot,
} from "urdf-loader";
import { disposeReplacedModel } from "@/utils/dispose-model";
import { loadRobot } from "@/utils/load-robot";
import { cancelPreview, incomingPreview } from "@/stores/preview";
import type { PreviewModel } from "../../../src/preview-message";

import { camera, controls, scene } from '@/stores/scene-store';
import { setJointValue, urdfStore, type LinkTreeNode } from '@/stores/urdf-store';
import { visualSettings } from '@/stores/visual-settings';
import { vscodeSettings } from '@/stores/vscode-settings';
import { JointType, isDraggableJoint, isFixedJoint } from '@/utils/joint-type';
import { extractAlphaFromRgbString } from '@/utils/threejs-tools';
import { vscode } from '@/utils/vscode-api';

/** 全局尺寸, 用于缩放坐标系 */
const globalScale = ref(1.0);

// 记录当前 load robot 时初始的相机位姿
const initialTarget = new THREE.Vector3();
const initialPosition = new THREE.Vector3();
let initialZoom = 1.0;
const cameraPoses = new Map<string, { position: THREE.Vector3; target: THREE.Vector3; zoom: number }>();
const jointValuePoses = new Map<string, Record<string, number>>();

watch(() => vscodeSettings.cacheCameraView, (enable) => {
    if (!enable) {
        cameraPoses.clear();
    }
}, { immediate: true });

watch(() => vscodeSettings.cacheJointValues, (enable) => {
    if (!enable) {
        jointValuePoses.clear();
    }
}, { immediate: true });

type InertiaHelperInstance = {
    root: THREE.Group;
    surface: THREE.Mesh;
    edges: THREE.LineSegments;
    surfaceMaterial: THREE.MeshBasicMaterial;
    edgeMaterial: THREE.LineBasicMaterial;
};

const INERTIA_HIGHLIGHT_EDGE_COLOR = new THREE.Color("#2563eb");
const INERTIA_HIGHLIGHT_SURFACE_OPACITY = 0.38;
const INERTIA_HIGHLIGHT_EDGE_OPACITY = 1.0;

const applyInertiaHelperAppearance = (
    helper: InertiaHelperInstance,
    highlighted: boolean
) => {
    const baseColor = new THREE.Color(visualSettings.inertiaColor);
    const baseOpacity = extractAlphaFromRgbString(visualSettings.inertiaColor) ?? 0.22;

    helper.surfaceMaterial.color.copy(baseColor);
    helper.surfaceMaterial.opacity = highlighted
        ? Math.max(baseOpacity, INERTIA_HIGHLIGHT_SURFACE_OPACITY)
        : baseOpacity;
    helper.surfaceMaterial.needsUpdate = true;

    helper.edgeMaterial.color.copy(
        highlighted ? INERTIA_HIGHLIGHT_EDGE_COLOR : baseColor
    );
    helper.edgeMaterial.opacity = highlighted
        ? INERTIA_HIGHLIGHT_EDGE_OPACITY
        : Math.max(baseOpacity, 0.55);
    helper.edgeMaterial.needsUpdate = true;

    helper.root.renderOrder = highlighted ? 5_100 : 5_000;
    helper.surface.renderOrder = highlighted ? 5_100 : 5_000;
    helper.edges.renderOrder = highlighted ? 5_101 : 5_001;
};

/**
 * 创建某个 link 的等效惯量盒辅助对象.
 * - 外层 group 对齐 inertial origin.
 * - 内层 group 对齐主惯量方向.
 */
const createInertiaHelper = (link: URDFLink): InertiaHelperInstance | null => {
    const equivalentBox = computeEquivalentInertiaBox(link);
    if (!equivalentBox) {
        return null;
    }

    const helperRoot = new THREE.Group();
    helperRoot.name = `${link.name}-inertia-helper`;
    helperRoot.position.copy(equivalentBox.inertialPosition);
    helperRoot.rotation.copy(equivalentBox.inertialRotation);

    const principalFrame = new THREE.Group();
    principalFrame.quaternion.copy(equivalentBox.principalRotation);

    const geometry = new THREE.BoxGeometry(
        equivalentBox.size.x,
        equivalentBox.size.y,
        equivalentBox.size.z
    );
    const baseColor = new THREE.Color(visualSettings.inertiaColor);
    const baseOpacity = extractAlphaFromRgbString(visualSettings.inertiaColor) ?? 0.22;
    const surfaceMaterial = new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: baseOpacity,
        premultipliedAlpha: true,
        color: baseColor,
        depthTest: false,
        depthWrite: false,
        side: THREE.DoubleSide,
    });
    const surface = new THREE.Mesh(geometry, surfaceMaterial);
    surface.renderOrder = 5_000;

    const edgeMaterial = new THREE.LineBasicMaterial({
        transparent: true,
        opacity: Math.max(baseOpacity, 0.55),
        color: baseColor,
        depthTest: false,
        depthWrite: false,
    });
    const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(geometry),
        edgeMaterial
    );
    edges.renderOrder = 5_001;

    principalFrame.add(surface, edges);
    helperRoot.add(principalFrame);
    helperRoot.traverse((obj) => obj.layers.set(1));

    // inertia box 常常位于 visual mesh 内部, 保持其可见更利于调试.
    helperRoot.traverse((obj) => {
        obj.renderOrder = Math.max(obj.renderOrder, 5_000);
    });
    markAsFrameHelper(helperRoot);

    return {
        root: helperRoot,
        surface,
        edges,
        surfaceMaterial,
        edgeMaterial,
    };
};

const { collisionMaterial,
    meshCache,
} = (() => {
    // 碰撞体材质
    const collisionMaterial = new THREE.MeshPhongMaterial({
        transparent: true,
        opacity: extractAlphaFromRgbString(visualSettings.collisionColor) ?? 0.35,
        shininess: 2.5,
        premultipliedAlpha: true,
        color: visualSettings.collisionColor,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
    });
    watch(() => visualSettings.collisionColor, (newColor) => {
        collisionMaterial.color = new THREE.Color(newColor);
        collisionMaterial.opacity = extractAlphaFromRgbString(newColor) ?? 0.35;
        collisionMaterial.needsUpdate = true;
    });

    // mesh 缓存对象
    const meshCache = new Map<string, THREE.Object3D>();
    watch(() => vscodeSettings.cacheMesh,
        (enable) => {
            if (!enable) {
                meshCache.clear();
            }
        }, { immediate: true }
    );

    // 创建世界坐标系
    const worldAxes: THREE.AxesHelper = new THREE.AxesHelper(1);
    worldAxes.layers.set(1); // 设置为注释层
    scene.add(worldAxes);
    watch(() => visualSettings.showWorldFrame, (show) => {
        worldAxes.visible = show;
    }, { immediate: true });
    // joint 和 link 的坐标系对象列表
    const jointAxes: Map<string, JointAxesHelper> = new Map();
    const linkAxes: Map<string, LinkAxesHelper> = new Map();
    const inertiaHelpers: Map<string, InertiaHelperInstance> = new Map();
    const updateInertiaHelpersVisibilityAndHighlight = () => {
        const canShowHoverInertia =
            !visualSettings.showInertia &&
            visualSettings.showInertiaWhenHover;
        inertiaHelpers.forEach((helper, linkName) => {
            const highlighted = linkName === urdfStore.hoveredLinkName;
            helper.root.visible =
                visualSettings.showInertia ||
                (canShowHoverInertia && highlighted);
            applyInertiaHelperAppearance(helper, highlighted);
        });
    };
    watch(() => urdfStore.robot, (robot) => {
        jointAxes.clear();
        linkAxes.clear();
        inertiaHelpers.clear();
        if (!robot) {
            return;
        }
        // 遍历所有 joint 和 link, 创建 jointAxes 和 linkAxes
        Object.entries<URDFJoint>(urdfStore.robot!.joints).forEach(
            ([joint_name, joint]) => {
                if (joint.jointType === "fixed") {
                    return;
                }
                const axesHelper = new JointAxesHelper(
                    visualSettings.jointFrameSize,
                    globalScale.value,
                    joint.axis,
                );
                axesHelper.setLayer(1); // 注释层
                axesHelper.visible = visualSettings.showJointFrames;
                joint.add(axesHelper);
                jointAxes.set(joint_name, axesHelper);
            }
        );
        Object.entries<URDFLink>(urdfStore.robot!.links).forEach(
            ([link_name, link]) => {
                const axesHelper = new LinkAxesHelper(
                    visualSettings.linkFrameSize,
                    globalScale.value,
                );
                axesHelper.setLayer(1); // 注释层
                axesHelper.visible = visualSettings.showLinkFrames;
                link.add(axesHelper);
                linkAxes.set(link_name, axesHelper);

                const inertiaHelper = createInertiaHelper(link);
                if (inertiaHelper) {
                    link.add(inertiaHelper.root);
                    inertiaHelpers.set(link_name, inertiaHelper);
                }
            }
        );
        updateInertiaHelpersVisibilityAndHighlight();
    });
    watch(() => visualSettings.showLinkFrames, (show) => {
        linkAxes.forEach((axes) => {
            axes.visible = show;
        });
    });
    watch(
        () => [
            visualSettings.showInertia,
            visualSettings.showInertiaWhenHover,
            visualSettings.inertiaColor,
            urdfStore.hoveredLinkName,
        ],
        () => {
            updateInertiaHelpersVisibilityAndHighlight();
        }
    );
    watch(globalScale, (newScale) => {
        worldAxes.scale.set(newScale * 1.5, newScale * 1.5, newScale * 1.5);
        jointAxes.forEach((axes) => {
            axes.setGlobalScale(newScale);
        });
        linkAxes.forEach((axes) => {
            axes.setGlobalScale(newScale);
        });
    }, { immediate: true });
    watch(() => visualSettings.jointFrameSize, (size) => {
        jointAxes.forEach((axes) => {
            axes.setSize(size);
        });
    });
    watch(() => visualSettings.linkFrameSize, (size) => {
        linkAxes.forEach((axes) => {
            axes.setSize(size);
        });
    });
    type FrameState = readonly [boolean, boolean, string | null];
    const updateFrames = (axes: Map<string, BaseAxesHelper>, state: FrameState, previous: FrameState) => {
        const [show, highlight, hovered] = state;
        const apply = (frame: BaseAxesHelper, name: string) => {
            const selected = highlight && name === hovered;
            frame.visible = show || selected;
            frame.setHovered(selected, highlight);
        };
        if (show !== previous[0]) {
            axes.forEach(apply);
        } else {
            for (const name of new Set([previous[2], hovered])) {
                const frame = name && axes.get(name);
                if (frame && name) apply(frame, name);
            }
        }
    };
    watch(() => [visualSettings.showJointFrames, vscodeSettings.highlightJointWhenHover, urdfStore.hoveredJointName] as const,
        (state, previous) => updateFrames(jointAxes, state, previous));
    watch(() => [visualSettings.showLinkFrames, vscodeSettings.highlightLinkWhenHover, urdfStore.hoveredLinkName] as const,
        (state, previous) => updateFrames(linkAxes, state, previous));

    return {
        collisionMaterial,
        meshCache,
    };
})();

const applyJointValues = (jointValues?: Record<string, number>) => {
    if (!jointValues) return;

    Object.entries(jointValues).forEach(([jointName, value]) => {
        if (!(jointName in urdfStore.jointValues)) {
            return;
        }

        let nextValue = value;
        const min = urdfStore.jointLimitMin[jointName];
        const max = urdfStore.jointLimitMax[jointName];

        if (min !== undefined) {
            nextValue = Math.max(min, nextValue);
        }
        if (max !== undefined) {
            nextValue = Math.min(max, nextValue);
        }

        setJointValue(jointName, nextValue);
    });
};

/**
 * 处理重置视野
 */
const resetCameraView = () => {
    if (!urdfStore.robot) return;
    // 计算物体的包围盒
    const box = computeRobotBounds(urdfStore.robot!);

    // 看是否存在相机姿态缓存
    const cameraPose = vscodeSettings.cacheCameraView
        ? cameraPoses.get(vscodeSettings.modelUri)
        : undefined;
    if (cameraPose) {
        // 存在则直接应用
        camera.position.copy(cameraPose.position);
        controls.target.copy(cameraPose.target);
        camera.zoom = cameraPose.zoom;
    } else {
        // 不存在则根据包围盒设置
        // 获取包围盒的中心和尺寸
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size); // 获取物体的大小
        box.getCenter(center); // 获取物体的中心

        // 计算包围盒对角线长度,用于确定摄像机的合适距离
        const maxSize = Math.max(size.x, size.y, size.z);
        const distance =
            maxSize / (2 * Math.tan((camera.fov * Math.PI) / 360)); // 摄像机距离
        const offset = 0.05; // 添加偏移量,确保物体完全在视野内

        // 设置相机位置和朝向
        camera.position.set(
            center.x + distance + offset,
            center.y + distance + offset,
            center.z + distance + offset
        );
        camera.zoom = 1;
        camera.lookAt(center);
        controls.target.copy(center);
    }

    camera.updateProjectionMatrix();
    controls.update();

    // 保存数据并重置标志
    initialTarget.copy(controls.target);
    initialPosition.copy(camera.position);
    initialZoom = camera.zoom;

    // 重设坐标系尺寸
    const size = box.getSize(new THREE.Vector3());
    globalScale.value = Math.max(size.x, size.y, size.z) || 1;
};

/**
 * 处理 Visual 和 Collision 的显示切换
 */
const updateGeometryVisibility = () => {
    if (!urdfStore.robot) return;
    for (const link of Object.values(urdfStore.robot.links)) {
        const visible = urdfStore.linkVisibility[link.name] ?? true;
        for (const node of link.children) {
            if ("isURDFCollider" in node) node.visible = visible && visualSettings.showCollision;
            if ("isURDFVisual" in node) node.visible = visible && visualSettings.showVisual;
        }
    }
};

/**
 * 构造关节值和关节类型等信息
 */
const constructJointStructure = () => {
    if (!urdfStore.robot) {
        urdfStore.jointValues = {} as Record<string, number>;
        urdfStore.jointLimitMin = {} as Record<string, number>;
        urdfStore.jointLimitMax = {} as Record<string, number>;
        urdfStore.jointTypes = {} as Record<string, JointType>;
        return;
    };
    const jointValues = {} as Record<string, number>;
    const jointLimitMin = {} as Record<string, number>;
    const jointLimitMax = {} as Record<string, number>;
    const jointTypes = {} as Record<string, JointType>;
    Object.entries<URDFJoint>(urdfStore.robot.joints).forEach(
        ([joint_name, joint]) => {
            if (isFixedJoint(joint.jointType)) {
                return;
            }
            jointTypes[joint_name] = joint.jointType as JointType;

            if (!isDraggableJoint(joint.jointType)) {
                return;
            }
            jointValues[joint_name] = 0.0;

            if (joint.jointType === JointType.CONTINUOUS) {
                jointLimitMin[joint_name] = -Math.PI * 2;
                jointLimitMax[joint_name] = Math.PI * 2;
                return;
            }
            jointLimitMin[joint_name] = joint.limit.lower;
            jointLimitMax[joint_name] = joint.limit.upper;
        }
    );
    urdfStore.jointValues = jointValues;
    urdfStore.jointLimitMax = jointLimitMax;
    urdfStore.jointLimitMin = jointLimitMin;
    urdfStore.jointTypes = jointTypes;
}

/**
 * 构造 link 名称-显示等信息
 */
const constructLinkStructure = () => {
    if (!urdfStore.robot) {
        urdfStore.linkTree = null;
        urdfStore.linkVisibility = {} as Record<string, boolean>;
        return;
    };
    const linkVisibility = {} as Record<string, boolean>;
    Object.entries<URDFLink>(urdfStore.robot.links).forEach(
        ([link_name, link]) => {
            linkVisibility[link_name] = true;
        }
    );

    function buildTree(_node: THREE.Object3D
    ): LinkTreeNode | null {
        if ("isURDFJoint" in _node) {
            for (const childLink of _node.children) {
                if ("isURDFLink" in childLink) return buildTree(childLink);
            }
            return null;
        }
        if ("isURDFLink" in _node) {
            const treeNode: LinkTreeNode = {
                name: _node.name,
                children: [],
            };
            for (const childJoint of _node.children) {
                const childTree = buildTree(childJoint);
                if (childTree) {
                    treeNode.children.push(childTree);
                }
            }
            return treeNode;
        }

        return null;
    }
    urdfStore.linkTree = buildTree(urdfStore.robot);
    urdfStore.linkVisibility = linkVisibility;
}

const loadURDF = async (model: PreviewModel) => {
    let parsing = true;
    const current = () => parsing && incomingPreview.value === model;
    const report = (message: string) => {
        if (current()) vscode.postMessage({ type: "error", requestId: model.requestId, message: `${model.filename}: ${message}` });
    };
    let robot: URDFRobot;
    try {
        robot = await loadRobot(model.urdfText, meshCache, () => vscodeSettings.cacheMesh, current, report);
    } catch (error) {
        report(error instanceof Error ? error.message : String(error));
        parsing = false;
        return;
    }
    if (!current()) return;
    const previous = urdfStore.robot;
    const previousUri = vscodeSettings.modelUri;
    const switching = model.modelUri !== previousUri;
    const sameFileJoints = !switching && previous ? { ...urdfStore.jointValues } : undefined;
    if (previous && switching) {
        if (vscodeSettings.cacheJointValues) jointValuePoses.set(previousUri, { ...urdfStore.jointValues });
        if (vscodeSettings.cacheCameraView && (!camera.position.equals(initialPosition) ||
            !controls.target.equals(initialTarget) || camera.zoom !== initialZoom)) {
            cameraPoses.set(previousUri, { position: camera.position.clone(), target: controls.target.clone(), zoom: camera.zoom });
        }
    }

    for (const link of Object.values(robot.links)) {
        for (const child of link.children) {
            if (!("isURDFCollider" in child)) continue;
            child.traverse(node => {
                if (node instanceof THREE.Mesh) {
                    node.material = collisionMaterial;
                    node.castShadow = node.receiveShadow = false;
                }
            });
        }
    }
    if (previous) {
        scene.remove(previous);
        disposeReplacedModel(previous, robot);
    }
    urdfStore.hoveredLinkName = urdfStore.hoveredJointName = null;
    urdfStore.isHoveredOnModel = false;
    urdfStore.robot = markRaw(robot);
    scene.add(robot);
    vscodeSettings.modelUri = model.modelUri;
    vscodeSettings.filename = model.filename;
    constructJointStructure();
    applyJointValues({ ...model.initialJointValues, ...(sameFileJoints ?? jointValuePoses.get(model.modelUri)) });
    constructLinkStructure();
    updateGeometryVisibility();
    if (model.reset_camera || switching) resetCameraView();
    vscode.postMessage({ type: "previewLoaded", requestId: model.requestId });
};

watch(incomingPreview, model => {
    if (model) void loadURDF(model);
}, { immediate: true });

watch(() => [visualSettings.showVisual, visualSettings.showCollision], () => {
    updateGeometryVisibility();
});

watch(
    () => urdfStore.requireReload,
    (requireReload) => {
        if (requireReload) {
            cancelPreview();
            cameraPoses.delete(vscodeSettings.modelUri);
            jointValuePoses.delete(vscodeSettings.modelUri);
            // 清空 mesh 缓存
            meshCache.clear();
            // 重置标志
            urdfStore.requireReload = false;
            // 请求新 URDF 内容
            vscode.postMessage({ type: "getNewURDF" });
        }
    }
);

</script>
<template>
</template>
