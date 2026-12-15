// How a change of price is said: «+ 4,8 %», «− 3,2 %» (one decimal, a true minus sign).
export const changeText = (percent: number): string =>
  `${percent < 0 ? "−" : "+"} ${Math.abs(percent).toFixed(1).replace(".", ",")} %`;
