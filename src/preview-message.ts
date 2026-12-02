export interface PreviewModel {
    type: "urdf";
    requestId: number;
    modelUri: string;
    filename: string;
    urdfText: string;
    initialJointValues: Record<string, number>;
    reset_camera: boolean;
}
