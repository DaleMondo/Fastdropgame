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
  { id: "volt", name: "Volt", price: 500, outer: "#13D9FF", inner: "#7B61FF", accent: "#FFE45E" },
  { id: "inferno", name: "Inferno", price: 1000, outer: "#FF3B2F", inner: "#FF9E45", accent: "#FFE45E" },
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
