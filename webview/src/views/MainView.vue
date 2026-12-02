<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, watch } from 'vue';
import { scene, camera, controls, renderer, dragControls } from '@/stores/scene-store';
import { measureSettings } from '@/stores/measure-settings';
import { measureStore } from '@/stores/measure-store';
import { visualSettings } from '@/stores/visual-settings';
import { vscodeSettings } from '@/stores/vscode-settings';
import { urdfStore } from '@/stores/urdf-store';
import ModuleUrdf from '@/modules/module-urdf.vue';

const urdfViewerRef = ref<HTMLElement | null>(null);
let frame: number | undefined;
function requestRender() {
    if (frame !== undefined || document.hidden) return;
    frame = requestAnimationFrame(() => {
        frame = undefined;
        renderer.render(scene, camera);
    });
}

function resize() {
    const viewer = urdfViewerRef.value;
    if (!viewer?.clientWidth || !viewer.clientHeight) return;
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(viewer.clientWidth, viewer.clientHeight);
    camera.aspect = viewer.clientWidth / viewer.clientHeight;
    camera.updateProjectionMatrix();
    requestRender();
}

watch([visualSettings, measureSettings, measureStore, vscodeSettings,
    () => urdfStore.robot, () => urdfStore.hoveredLinkName, () => urdfStore.hoveredJointName,
], requestRender, { flush: 'post' });
watch([() => urdfStore.jointValues, () => urdfStore.linkVisibility], requestRender, { deep: true, flush: 'post' });

// Measurement overlays and dragged labels also change directly during canvas input.
const inputEvents = ['pointermove', 'pointerleave', 'mousemove', 'mouseup', 'dblclick'] as const;
const leave = () => dragControls.onMouseLeaveCallback();
const observer = new ResizeObserver(resize);
onMounted(() => {
    const viewer = urdfViewerRef.value!;
    viewer.appendChild(renderer.domElement);
    observer.observe(viewer);
    viewer.addEventListener('pointerleave', leave);
    inputEvents.forEach(type => viewer.addEventListener(type, requestRender));
    window.addEventListener('keydown', requestRender);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', requestRender);
    controls.addEventListener('change', requestRender);
    resize();
});
onBeforeUnmount(() => {
    observer.disconnect();
    urdfViewerRef.value?.removeEventListener('pointerleave', leave);
    inputEvents.forEach(type => urdfViewerRef.value?.removeEventListener(type, requestRender));
    window.removeEventListener('keydown', requestRender);
    window.removeEventListener('resize', resize);
    document.removeEventListener('visibilitychange', requestRender);
    controls.removeEventListener('change', requestRender);
    if (frame !== undefined) cancelAnimationFrame(frame);
});
</script>

<template>
    <div ref="urdfViewerRef"><module-urdf /></div>
</template>
