export type BallSkin = {
  id: string;
  name: string;
  price: number;
  outer: string;
  inner: string;
  accent: string;
};

export const BALL_CATALOG: BallSkin[] = [
  { id: "classic", name: "Classic", price: 0, outer: "#8D3D1F", inner: "#D86B2F", accent: "#FFF4D6" },
  { id: "mint", name: "Mint", price: 100, outer: "#0F766E", inner: "#5EEAD4", accent: "#ECFEFF" },
  { id: "berry", name: "Berry", price: 250, outer: "#9D174D", inner: "#F472B6", accent: "#FFE4E6" },
  { id: "volt", name: "Volt", price: 500, outer: "#13D9FF", inner: "#7B61FF", accent: "#FFE45E" },
  { id: "sunset", name: "Sunset", price: 500, outer: "#EA580C", inner: "#FB7185", accent: "#FEF3C7" },
  { id: "aqua", name: "Aqua", price: 750, outer: "#0369A1", inner: "#22D3EE", accent: "#E0F2FE" },
  { id: "inferno", name: "Inferno", price: 1000, outer: "#FF3B2F", inner: "#FF9E45", accent: "#FFE45E" },
  { id: "lavender", name: "Lavender", price: 1500, outer: "#6D28D9", inner: "#C084FC", accent: "#F5F3FF" },
  { id: "meadow", name: "Meadow", price: 2000, outer: "#166534", inner: "#84CC16", accent: "#ECFCCB" },
  { id: "cobalt", name: "Cobalt", price: 3000, outer: "#1D4ED8", inner: "#38BDF8", accent: "#DBEAFE" },
  { id: "coral", name: "Coral", price: 4000, outer: "#BE123C", inner: "#FB7185", accent: "#FFF1F2" },
  { id: "gold", name: "Gold", price: 5000, outer: "#A16207", inner: "#FACC15", accent: "#FFFBEB" },
  { id: "neon", name: "Neon", price: 6500, outer: "#4C1D95", inner: "#D946EF", accent: "#67E8F9" },
  { id: "aurora", name: "Aurora", price: 8000, outer: "#115E59", inner: "#2DD4BF", accent: "#A7F3D0" },
  { id: "ruby", name: "Ruby", price: 10000, outer: "#991B1B", inner: "#EF4444", accent: "#FECACA" },
  { id: "ice", name: "Ice", price: 12000, outer: "#164E63", inner: "#67E8F9", accent: "#F0FDFA" },
  { id: "royal", name: "Royal", price: 14000, outer: "#312E81", inner: "#818CF8", accent: "#E0E7FF" },
  { id: "toxic", name: "Toxic", price: 16000, outer: "#365314", inner: "#A3E635", accent: "#F7FEE7" },
  { id: "cosmic", name: "Cosmic", price: 18000, outer: "#581C87", inner: "#E879F9", accent: "#C4B5FD" },
  { id: "diamond", name: "Diamond", price: 20000, outer: "#0E7490", inner: "#BAE6FD", accent: "#FFFFFF" },
];

export function getBallSkin(id: string) {
  return BALL_CATALOG.find((ball) => ball.id === id) ?? BALL_CATALOG[0];
}

export function purchaseBall(points: number, ownedBallIds: string[], ballId: string) {
  const ball = getBallSkin(ballId);
  if (ownedBallIds.includes(ball.id)) {
    return { success: true, points, ownedBallIds };
  }
  if (points < ball.price) {
    return { success: false, points, ownedBallIds };
  }
  return {
    success: true,
    points: points - ball.price,
    ownedBallIds: [...ownedBallIds, ball.id],
  };
}
