import { shallowRef } from "vue";
import type { PreviewModel } from "../../../src/preview-message";

export const incomingPreview = shallowRef<PreviewModel>();
let latest = 0;
let awaitingModel = false;

export function cancelPreview() {
    awaitingModel = false;
    incomingPreview.value = undefined;
}

export function beginPreview(requestId: number) {
    if (!Number.isSafeInteger(requestId) || requestId <= latest) return;
    latest = requestId;
    awaitingModel = true;
    incomingPreview.value = undefined;
}

export function receivePreview(model: PreviewModel) {
    if (model.requestId !== latest || !awaitingModel) return;
    awaitingModel = false;
    incomingPreview.value = model;
}
