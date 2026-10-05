import React from "react";
import { Circle, Ellipse, G, Line, Path, Rect } from "react-native-svg";

import type { BallSkin } from "@/lib/game/shop";

/**
 * Shared 100x100 artwork used by the shop previews and live gameplay.
 * The caller supplies the surrounding SVG scale/position.
 */
export function BallArt({
  ball,
  artScale = 1,
}: {
  ball: BallSkin;
  artScale?: number;
}) {
  const faceIds = new Set([
    "berry",
    "sunset",
    "aqua",
    "inferno",
    "meadow",
    "coral",
    "ruby",
    "royal",
    "toxic",
  ]);
  const objectId = ball.id;

  return (
    <G
      transform={
        artScale === undefined
          ? undefined
          : `scale(${artScale}) translate(-50 -50)`
      }
    >
      <Circle
        cx={50}
        cy={50}
        r={45}
        fill={ball.outer}
        stroke={ball.accent}
        strokeWidth={4}
      />
      {ball.shape === "football" ? (
        <G>
          <Path
            d="M16 42 Q50 12 84 42 Q73 73 50 86 Q26 72 16 42Z"
            fill={ball.inner}
            opacity={0.9}
          />
          <Path
            d="M25 34 Q50 19 75 34"
            fill="none"
            stroke={ball.accent}
            strokeWidth={4}
            strokeLinecap="round"
          />
          <Line
            x1={50}
            y1={25}
            x2={50}
            y2={70}
            stroke={ball.accent}
            strokeWidth={5}
            strokeLinecap="round"
          />
          {[36, 45, 54].map((y) => (
            <Line
              key={y}
              x1={40}
              y1={y}
              x2={60}
              y2={y}
              stroke={ball.accent}
              strokeWidth={3}
            />
          ))}
        </G>
      ) : ball.shape === "baseball" ? (
        <G>
          <Path
            d="M20 26 Q48 48 20 74"
            fill="none"
            stroke={ball.accent}
            strokeWidth={5}
            strokeDasharray="5 5"
          />
          <Path
            d="M80 26 Q52 48 80 74"
            fill="none"
            stroke={ball.accent}
            strokeWidth={5}
            strokeDasharray="5 5"
          />
        </G>
      ) : ball.shape === "bowling" ? (
        <G>
          <Circle cx={38} cy={34} r={7} fill={ball.accent} />
          <Circle cx={57} cy={30} r={7} fill={ball.accent} />
          <Circle cx={50} cy={48} r={7} fill={ball.accent} />
          <Path
            d="M20 68 Q50 84 80 68"
            fill="none"
            stroke={ball.inner}
            strokeWidth={5}
            opacity={0.7}
          />
        </G>
      ) : ball.shape === "tennis" ? (
        <G>
          <Path
            d="M24 16 Q63 34 76 64 Q82 77 72 86"
            fill="none"
            stroke={ball.accent}
            strokeWidth={6}
          />
          <Path
            d="M76 14 Q38 34 25 64 Q19 77 29 86"
            fill="none"
            stroke={ball.accent}
            strokeWidth={6}
          />
        </G>
      ) : faceIds.has(objectId) ? (
        <G>
          {objectId === "aqua" ? (
            <G>
              <Circle
                cx={50}
                cy={50}
                r={27}
                fill="#F8FAFC"
                stroke={ball.accent}
                strokeWidth={3}
              />
              <Circle cx={50} cy={50} r={11} fill={ball.inner} />
              <Circle cx={54} cy={46} r={4} fill="#101936" />
              <Path
                d="M35 67 Q50 76 65 67"
                fill="none"
                stroke="#101936"
                strokeWidth={3}
                strokeLinecap="round"
              />
            </G>
          ) : objectId === "meadow" ? (
            <G>
              <Path
                d="M24 39 Q29 18 39 28 Q50 17 61 28 Q71 18 76 39 L72 68 Q50 84 28 68Z"
                fill={ball.inner}
              />
              <Circle cx={39} cy={47} r={5} fill="#101936" />
              <Circle cx={61} cy={47} r={5} fill="#101936" />
              <Path
                d="M38 62 Q50 71 62 62"
                fill="none"
                stroke="#101936"
                strokeWidth={3}
                strokeLinecap="round"
              />
            </G>
          ) : objectId === "royal" ? (
            <G>
              <Path
                d="M25 42 L31 70 Q50 82 69 70 L75 42 L62 52 L50 37 L38 52Z"
                fill={ball.inner}
                stroke={ball.accent}
                strokeWidth={3}
              />
              <Circle cx={40} cy={48} r={4} fill="#101936" />
              <Circle cx={60} cy={48} r={4} fill="#101936" />
              <Path
                d="M44 61 Q50 66 56 61"
                fill="none"
                stroke="#101936"
                strokeWidth={3}
                strokeLinecap="round"
              />
            </G>
          ) : objectId === "toxic" ? (
            <G>
              <Path
                d="M27 37 L36 27 L50 32 L64 27 L73 37 L69 70 Q50 83 31 70Z"
                fill={ball.inner}
              />
              <Circle cx={40} cy={48} r={6} fill="#101936" />
              <Circle cx={60} cy={48} r={6} fill="#101936" />
              <Path
                d="M36 62 Q50 77 64 62"
                fill="none"
                stroke={ball.accent}
                strokeWidth={4}
                strokeLinecap="round"
              />
            </G>
          ) : (
            <G>
              <Circle cx={39} cy={47} r={6} fill="#101936" />
              <Circle cx={61} cy={47} r={6} fill="#101936" />
              <Circle cx={37} cy={45} r={2} fill="#FFF4D6" />
              <Circle cx={59} cy={45} r={2} fill="#FFF4D6" />
              <Path
                d={
                  objectId === "ruby"
                    ? "M35 63 Q50 76 65 63"
                    : "M37 62 Q50 70 63 62"
                }
                fill="none"
                stroke="#101936"
                strokeWidth={3}
                strokeLinecap="round"
              />
              {objectId === "inferno" ? (
                <Path
                  d="M39 35 Q50 24 61 35"
                  fill="none"
                  stroke={ball.accent}
                  strokeWidth={4}
                  strokeLinecap="round"
                />
              ) : null}
            </G>
          )}
        </G>
      ) : objectId === "volt" ? (
        <G>
          <Rect
            x={27}
            y={32}
            width={46}
            height={37}
            rx={9}
            fill={ball.inner}
            stroke={ball.accent}
            strokeWidth={3}
          />
          <Circle cx={41} cy={49} r={5} fill="#101936" />
          <Circle cx={59} cy={49} r={5} fill="#101936" />
          <Path
            d="M40 61 L47 56 L53 62 L60 56"
            fill="none"
            stroke={ball.accent}
            strokeWidth={3}
          />
          <Line
            x1={50}
            y1={22}
            x2={50}
            y2={32}
            stroke={ball.accent}
            strokeWidth={3}
          />
          <Circle cx={50} cy={18} r={4} fill={ball.accent} />
        </G>
      ) : objectId === "gold" ? (
        <G>
          <Path
            d="M27 35 L36 51 L50 30 L64 51 L73 35 L68 72 Q50 82 32 72Z"
            fill={ball.inner}
            stroke={ball.accent}
            strokeWidth={3}
          />
          {[36, 50, 64].map((x) => (
            <Circle key={x} cx={x} cy={58} r={3} fill={ball.accent} />
          ))}
        </G>
      ) : objectId === "neon" ? (
        <G>
          <Path
            d="M50 22 L57 39 L75 40 L61 51 L66 69 L50 59 L34 69 L39 51 L25 40 L43 39Z"
            fill={ball.inner}
            stroke={ball.accent}
            strokeWidth={3}
          />
          <Circle cx={42} cy={45} r={3} fill="#101936" />
          <Circle cx={58} cy={45} r={3} fill="#101936" />
        </G>
      ) : objectId === "aurora" ? (
        <G>
          <Path
            d="M22 58 Q31 30 50 45 Q69 30 78 58 Q69 78 50 78 Q31 78 22 58Z"
            fill={ball.inner}
          />
          <Path
            d="M37 58 Q50 68 63 58"
            fill="none"
            stroke={ball.accent}
            strokeWidth={4}
            strokeLinecap="round"
          />
          <Path
            d="M35 48 Q42 43 47 48 M53 48 Q58 43 65 48"
            fill="none"
            stroke="#101936"
            strokeWidth={3}
            strokeLinecap="round"
          />
        </G>
      ) : objectId === "ice" ? (
        <G>
          <Circle
            cx={50}
            cy={52}
            r={25}
            fill={ball.inner}
            stroke={ball.accent}
            strokeWidth={3}
          />
          <Circle cx={41} cy={47} r={4} fill="#101936" />
          <Circle cx={59} cy={47} r={4} fill="#101936" />
          <Path
            d="M40 61 Q50 68 60 61"
            fill="none"
            stroke="#101936"
            strokeWidth={3}
            strokeLinecap="round"
          />
          <Path
            d="M35 28 L41 18 L47 28 M53 28 L59 18 L65 28"
            fill={ball.accent}
          />
        </G>
      ) : (
        <G>
          <Circle cx={50} cy={50} r={28} fill={ball.inner} opacity={0.7} />
          <Path
            d="M24 60 Q38 35 54 52 T80 36"
            fill="none"
            stroke={ball.accent}
            strokeWidth={6}
            strokeLinecap="round"
          />
          <Circle cx={35} cy={33} r={5} fill={ball.accent} />
          <Circle cx={69} cy={70} r={5} fill={ball.accent} />
        </G>
      )}
      <Ellipse
        cx={38}
        cy={26}
        rx={16}
        ry={8}
        fill="#FFFFFF"
        opacity={0.22}
        transform="rotate(-25 38 26)"
      />
    </G>
  );
}
