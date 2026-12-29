// The longest an operation waits for its «Deshacer». A clock that jumps never holds one back for longer. In its own file: the
// host's first load takes it without the queue.
export const holdMaxMs = 60_000;
