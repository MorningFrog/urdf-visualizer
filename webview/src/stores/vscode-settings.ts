import { reactive } from "vue";

export interface VscodeSettings {
    modelUri: string;
    /** 打开的 URDF/Xacro 文件名 */
    filename: string;
    /** 是否缓存 mesh 素材 */
    cacheMesh: boolean;
    /** 是否显示提示信息 */
    showTips: boolean;
    /** 鼠标悬停时是否高亮关节 */
    highlightJointWhenHover: boolean;
    /** 鼠标悬停时是否高亮连杆 */
    highlightLinkWhenHover: boolean;
    /** 切换文件时是否缓存并恢复相机视角 */
    cacheCameraView: boolean;
    /** 切换文件时是否缓存并恢复关节值 */
    cacheJointValues: boolean;
    /** Lock preview to the top-level previewed file; saves to child includes re-render the top. */
    lockToPreviewedFile: boolean;
}

export const vscodeSettings = reactive<VscodeSettings>({
    modelUri: "",
    filename: "",
    cacheMesh: true,
    showTips: true,
    highlightJointWhenHover: true,
    highlightLinkWhenHover: true,
    cacheCameraView: true,
    cacheJointValues: false,
    lockToPreviewedFile: false,
});
