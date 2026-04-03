export interface Point2D {
  x: number;
  y: number;
}

export type Color = string; // CSS color string

export type Direction = "left" | "right";

export type EasingFunction =
  | "linear"
  | "ease"
  | "ease-in"
  | "ease-out"
  | "ease-in-out"
  | `cubic-bezier(${number}, ${number}, ${number}, ${number})`;
