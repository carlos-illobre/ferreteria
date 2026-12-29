// RF-RS-09: the receipt says «Apellido, Nombre»; the screens, as people say it: «Nombre Apellido».
export const plainName = (name: string): string => name.split(", ").toReversed().join(" ");
