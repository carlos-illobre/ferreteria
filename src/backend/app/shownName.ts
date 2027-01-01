// RF-US-28: how a person is named to others: their Google profile's name, never their email; «Alguien» while it has none.
export const shownName = (name: string | null): string =>
  name !== null && name !== "" && !name.includes("@") ? name : "Alguien";
