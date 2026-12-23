// The characters XML 1.0 forbids (RF-PN-19): controls but tab, line feed and carriage return, U+FFFE, U+FFFF and a
// lone half of a surrogate pair. Neither a file nor a name may hold them.
// eslint-disable-next-line no-control-regex -- matching the control characters is the point.
export const forbiddenCharacters = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]|\p{Cs}/u;
