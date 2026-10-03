import React from "react";
import { Text, type TextProps } from "react-native";

/**
 * Game UI text stays at its designed size so Android accessibility font scaling
 * cannot push fixed HUD and menu layouts off-screen.
 */
export function GameText(props: TextProps) {
  return <Text {...props} allowFontScaling={false} />;
}
