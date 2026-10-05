export type BallShape =
  | "football"
  | "baseball"
  | "bowling"
  | "tennis"
  | "pattern";

export type BallSkin = {
  id: string;
  name: string;
  price: number;
  outer: string;
  inner: string;
  accent: string;
  shape: BallShape;
};

export const BALL_CATALOG: BallSkin[] = [
  {
    id: "classic",
    name: "Real Football",
    price: 0,
    outer: "#8D3D1F",
    inner: "#D86B2F",
    accent: "#FFF4D6",
    shape: "football",
  },
  {
    id: "baseball",
    name: "Baseball",
    price: 100,
    outer: "#F8FAFC",
    inner: "#F8FAFC",
    accent: "#DC2626",
    shape: "baseball",
  },
  {
    id: "berry",
    name: "Berry Buddy",
    price: 250,
    outer: "#9D174D",
    inner: "#F472B6",
    accent: "#FFE4E6",
    shape: "pattern",
  },
  {
    id: "volt",
    name: "Volt Bot",
    price: 500,
    outer: "#13D9FF",
    inner: "#7B61FF",
    accent: "#FFE45E",
    shape: "pattern",
  },
  {
    id: "sunset",
    name: "Sunset Smile",
    price: 500,
    outer: "#EA580C",
    inner: "#FB7185",
    accent: "#FEF3C7",
    shape: "pattern",
  },
  {
    id: "aqua",
    name: "Aqua Alien",
    price: 750,
    outer: "#0369A1",
    inner: "#22D3EE",
    accent: "#E0F2FE",
    shape: "pattern",
  },
  {
    id: "bowling",
    name: "Bowling Ball",
    price: 1500,
    outer: "#111827",
    inner: "#374151",
    accent: "#F9FAFB",
    shape: "bowling",
  },
  {
    id: "inferno",
    name: "Inferno Grin",
    price: 1000,
    outer: "#6D28D9",
    inner: "#C084FC",
    accent: "#F5F3FF",
    shape: "pattern",
  },
  {
    id: "meadow",
    name: "Meadow Monster",
    price: 2000,
    outer: "#166534",
    inner: "#84CC16",
    accent: "#ECFCCB",
    shape: "pattern",
  },
  {
    id: "cobalt",
    name: "Cobalt Robo",
    price: 3000,
    outer: "#1D4ED8",
    inner: "#38BDF8",
    accent: "#DBEAFE",
    shape: "pattern",
  },
  {
    id: "coral",
    name: "Coral Clown",
    price: 4000,
    outer: "#BE123C",
    inner: "#FB7185",
    accent: "#FFF1F2",
    shape: "pattern",
  },
  {
    id: "gold",
    name: "Golden Crown",
    price: 5000,
    outer: "#A16207",
    inner: "#FACC15",
    accent: "#FFFBEB",
    shape: "pattern",
  },
  {
    id: "neon",
    name: "Neon Star",
    price: 6500,
    outer: "#4C1D95",
    inner: "#D946EF",
    accent: "#67E8F9",
    shape: "pattern",
  },
  {
    id: "aurora",
    name: "Aurora Cloud",
    price: 8000,
    outer: "#115E59",
    inner: "#2DD4BF",
    accent: "#A7F3D0",
    shape: "pattern",
  },
  {
    id: "ruby",
    name: "Ruby Vampire",
    price: 10000,
    outer: "#991B1B",
    inner: "#EF4444",
    accent: "#FECACA",
    shape: "pattern",
  },
  {
    id: "ice",
    name: "Ice Yeti",
    price: 12000,
    outer: "#164E63",
    inner: "#67E8F9",
    accent: "#F0FDFA",
    shape: "pattern",
  },
  {
    id: "royal",
    name: "Royal King",
    price: 14000,
    outer: "#312E81",
    inner: "#818CF8",
    accent: "#E0E7FF",
    shape: "pattern",
  },
  {
    id: "toxic",
    name: "Toxic Alien",
    price: 16000,
    outer: "#365314",
    inner: "#A3E635",
    accent: "#F7FEE7",
    shape: "pattern",
  },
  {
    id: "cosmic",
    name: "Cosmic Planet",
    price: 18000,
    outer: "#581C87",
    inner: "#E879F9",
    accent: "#C4B5FD",
    shape: "pattern",
  },
  {
    id: "tennis",
    name: "Tiny Tennis",
    price: 20000,
    outer: "#A3E635",
    inner: "#D9F99D",
    accent: "#FFFFFF",
    shape: "tennis",
  },
];

export function getBallSkin(id: string) {
  return BALL_CATALOG.find((ball) => ball.id === id) ?? BALL_CATALOG[0];
}

export function purchaseBall(
  points: number,
  ownedBallIds: string[],
  ballId: string,
) {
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
