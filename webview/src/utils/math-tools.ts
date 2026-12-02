import type { Vector3 } from "three";
import { surfaceArea, triangulatePolygon } from "./polygon";
import { LengthUnit, AngleUnit } from "./units";
import { measureSettings } from "@/stores/measure-settings";
import { visualSettings } from "@/stores/visual-settings";

/**
 * 获取长度单位转换倍率
 */
export function getLengthUnitMultiplier() {
    switch (visualSettings.lengthUnit) {
        case LengthUnit.Millimeters:
            return 1000;
        case LengthUnit.Centimeters:
            return 100;
        case LengthUnit.Meters:
            return 1;
        default:
            return 1;
    }
}

/**
 * 计算两点间角度
 * @param dir0 边1方向向量
 * @param dir2 边2方向向量
 * @returns 角度值/弧度值(0-180度或0-pi弧度)
 */
export function calculateAngle(dir0: Vector3, dir2: Vector3) {
    // 计算夹角(弧度)
    const angleRad = dir0.angleTo(dir2);
    if (visualSettings.angleUnit === AngleUnit.Radians) {
        return angleRad;
    }
    // 转换为角度制
    return (angleRad * 180) / Math.PI;
}

/**
 * 计算直线和角平分线方向
 * @param startPoint 起点
 * @param middlePoint 控制点
 * @param endPoint 终点
 * @return 返回一个数组,包含两条边的方向向量和角平分线方向向量,
 * 例如: [dir0, dir1, dir2], 其中dir0是起点到控制点的方向, dir1是角平分线方向, dir2是控制点到终点的方向.
 */
export function getAngleBisector(
    startPoint: Vector3,
    middlePoint: Vector3,
    endPoint: Vector3
) {
    // 获取两个边向量
    const dir0 = startPoint.clone().sub(middlePoint).normalize();
    const dir2 = endPoint.clone().sub(middlePoint).normalize();
    // 角平分线 = 单位化(两边向量之和)
    const dir1 = dir0.clone().add(dir2).normalize();
    return [dir0, dir1, dir2];
}

export function calculateArea(points: Vector3[]) {
    return surfaceArea(points, triangulatePolygon(points)) * getLengthUnitMultiplier() ** 2;
}

/**
 * 测量数字格式化
 * @param num 原始数值
 * @returns 格式化字符串(根据 precision 和 useSciNotation 调整小数位数)
 */
export function measureNumberToString(num: number): string {
    if (measureSettings.useSciNotation) {
        return num.toExponential(measureSettings.precision - 1);
    }

    const numAbs = Math.abs(num);
    const numSign = num < 0 ? -1 : 1;
    const precision = measureSettings.precision;

    // 根据数值大小动态调整小数位数
    if (numAbs !== 0) {
        const log10 = Math.log10(numAbs);
        if (log10 >= precision) {
            // 大于等于 10^precision 的数值
            return Math.round(num).toString();
        } else if (log10 >= 0) {
            // 介于 1 和 10^precision 之间的数值 (含 1)
            return num.toFixed(precision - Math.floor(log10) - 1);
        } else {
            // 小于 1 的数值
            const places = precision + Math.ceil(-log10) - 1;
            return places <= 100 ? num.toFixed(places) : num.toExponential(precision - 1);
        }
    }

    return num.toString();
}

function toFiniteNumber(value: number | string | null | undefined): number | null {
    if (typeof value === "number") {
        return Number.isFinite(value) ? value : null;
    }
    if (typeof value === "string") {
        const trimmedValue = value.trim();
        if (trimmedValue === "") {
            return null;
        }
        const numericValue = Number(trimmedValue);
        return Number.isFinite(numericValue) ? numericValue : null;
    }
    return null;
}

/**
 * 关节值格式化, 比 measureNumberToString 更简洁, 只需要保留 2 位小数
 * @param value
 * @param isAngle
 */
export function jointValueToString(
    value: number | string | null | undefined,
    isAngle: boolean
): string {
    const numericValue = toFiniteNumber(value);
    if (numericValue === null) {
        return "";
    }

    if (isAngle) {
        let displayValue = numericValue;
        switch (visualSettings.angleUnit) {
            case AngleUnit.Degrees:
                // 弧度转角度
                displayValue = (displayValue * 180) / Math.PI;
                return displayValue.toFixed(0);
            case AngleUnit.Radians:
                // 保持弧度制
                return displayValue.toFixed(2);
        }
    } else {
        const multiplier = getLengthUnitMultiplier();
        const displayValue = numericValue * multiplier;
        return displayValue.toFixed(2);
    }
}

export function formatJointValueWithUnit(
    value: number | string | null | undefined,
    isAngle: boolean
): string {
    let valueStr = jointValueToString(value, isAngle);
    if (valueStr === "") {
        return "";
    }
    if (isAngle) {
        switch (visualSettings.angleUnit) {
            case AngleUnit.Degrees:
                valueStr += "°";
                break;
            case AngleUnit.Radians:
                valueStr += " rad";
                break;
        }
    } else {
        switch (visualSettings.lengthUnit) {
            case LengthUnit.Millimeters:
                valueStr += " mm";
                break;
            case LengthUnit.Centimeters:
                valueStr += " cm";
                break;
            case LengthUnit.Meters:
                valueStr += " m";
                break;
        }
    }
    return valueStr;
}
