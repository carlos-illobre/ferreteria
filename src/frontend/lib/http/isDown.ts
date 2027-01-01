// The proxy in front of the server could not reach it: the server is down for the device. The server's own words (JSON) say
// that another service failed (the AI that reads the photos, GitHub): the server is there.
export const isDown = ({ status, headers }: Response): boolean =>
  status >= 502 && status <= 504 && !headers.get("Content-Type")?.includes("json");
