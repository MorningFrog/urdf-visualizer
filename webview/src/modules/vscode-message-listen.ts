import { beginPreview, receivePreview } from "@/stores/preview";
import { createApp, type App as VueApp } from "vue";
import FloatingVue from "floating-vue";
import Vue3ColorPicker from "vue3-colorpicker";
import { vscodeSettings } from "@/stores/vscode-settings";
import { visualSettings } from "@/stores/visual-settings";
import { measureSettings } from "@/stores/measure-settings";
import { vscode } from "@/utils/vscode-api";
import { i18nMessages } from "@/stores/i18n";
import App from "@/App.vue";
import { vClampCenterX } from "@/directives/clampCenterX";

let app: VueApp<Element> | null = null;

function assignDefined<T extends object>(
    target: T,
    source: Partial<T> | undefined
) {
    if (!source) {
        return;
    }

    Object.entries(source).forEach(([key, value]) => {
        if (value !== undefined) {
            (target as Record<string, unknown>)[key] = value;
        }
    });
}

// 监听来自 vscode 的消息
window.addEventListener("message", (event) => {
    const message = event.data;

    if (message.type === "settings" || message.type === "init") {
        if (message.i18n !== undefined) {
            // 翻译信息
            Object.assign(i18nMessages, message.i18n);
        }

        assignDefined(vscodeSettings, message.vscodeSettings);
        assignDefined(visualSettings, message.visualSettings);
        assignDefined(measureSettings, message.measureSettings);

        // 兼容旧版消息格式
        assignDefined(vscodeSettings, {
            cacheMesh: message.cacheMesh,
            showTips: message.showTips,
            highlightJointWhenHover: message.highlightJointWhenHover,
            highlightLinkWhenHover: message.highlightLinkWhenHover,
        });
        assignDefined(visualSettings, {
            backgroundColor: message.backgroundColor,
            showInertiaWhenHover: message.showInertiaWhenHover,
        });
    }
    if (message.type === "previewStart") beginPreview(message.requestId);
    if (message.type === "urdf") receivePreview(message);

    // 延迟创建 Vue 应用, 确保设置已应用
    if (message.type === "init") {
        if (app) return; // 避免重复初始化
        app = createApp(App);
        app.use(FloatingVue)
            .use(Vue3ColorPicker)
            .directive("clamp-center-x", vClampCenterX);
        app.mount("#app");
    }
});

// 通知 VSCode Webview 已准备好接收消息
vscode.postMessage({ type: "webviewReady" });
