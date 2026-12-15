import { useNavigate } from "@lib/motion/useNavigate";

// RF-US-07: once in, the first screen is Vender.
export const useEnterApp = (): ((delay?: number) => void) => {
  const navigate = useNavigate();
  return (delay = 0) => {
    setTimeout(() => navigate("/sell"), delay);
  };
};
