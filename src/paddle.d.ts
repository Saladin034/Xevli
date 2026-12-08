interface PaddleItem {
  priceId: string;
  quantity: number;
}

interface PaddleCheckoutOptions {
  items: PaddleItem[];
  customer?: { email?: string };
}

interface PaddleInstance {
  Environment: { set: (env: string) => void };
  Initialize: (options: { token: string }) => void;
  Checkout: { open: (options: PaddleCheckoutOptions) => void };
}

declare global {
  interface Window {
    Paddle?: PaddleInstance;
  }
}

export {};