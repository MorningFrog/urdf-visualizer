// urdf-loader ships declarations for the loader and model classes only.
declare module "urdf-loader/src/URDFDragControls" {
    import type { Camera, Raycaster, Scene, Vector3 } from "three";
    import type { URDFJoint } from "urdf-loader";

    export class PointerURDFDragControls {
        constructor(scene: Scene, camera: Camera, element: HTMLElement);
        camera: Camera;
        raycaster: Raycaster;
        manipulating: URDFJoint | null;
        hitDistance: number;
        initialGrabPoint: Vector3;
        updateJoint(joint: URDFJoint, angle: number): void;
        dispose(): void;
    }
}
