// The one place that turns an error into an answer (ADR-0028 §7, ADR-0046 §3): an ApiError answers { code, message }
// with its status, an error of the host's own is answered by refusalOf, and anything else is a server failure (disk
// full, database locked): logged and answered 500 without details. onAnswered then sees every answered error
// (ADR-0052 §4 and §6); it is awaited, what it throws is only logged, and it never changes the answer.
import type { Context, Env, ErrorHandler } from "hono";
import { matchedRoutes, routePath } from "hono/route";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { guardCodes, type ErrorBody } from "../shared/protocol";
import { ApiError } from "./apiError";

export interface Refusal {
  status: ContentfulStatusCode;
  body: ErrorBody;
}

export interface Answered {
  status: ContentfulStatusCode;
  code: string;
  // The route as declared, «POST /api/sell/:id»: never the address with its ids.
  route: string;
  error: Error;
  // A server failure (500), not a refusal.
  isFailure: boolean;
}

export interface AnswerErrorOptions<E extends Env> {
  refusalOf?: (error: Error) => Refusal | undefined;
  onAnswered?: (answered: Answered, c: Context<E>) => Promise<void> | void;
}

const failure: Refusal = {
  status: 500,
  body: { code: guardCodes.serverFailure, message: "The server could not answer." },
};

const refusalFor = (error: Error, refusalOf: AnswerErrorOptions<Env>["refusalOf"]): Refusal | undefined =>
  error instanceof ApiError
    ? { status: error.status, body: { code: error.code, message: error.message } }
    : refusalOf?.(error);

// The endpoint the request matched (middlewares are declared for ALL methods); without one, the pattern of the
// middleware that refused it.
const declaredRoute = (c: Context): string => {
  const endpoint = matchedRoutes(c).findLast((route) => route.method !== "ALL");
  return `${c.req.method} ${endpoint?.path ?? routePath(c)}`;
};

export const createAnswerError =
  <E extends Env>({ refusalOf, onAnswered }: AnswerErrorOptions<E> = {}): ErrorHandler<E> =>
  async (error, c) => {
    const refusal = refusalFor(error, refusalOf);
    const isFailure = refusal === undefined;
    if (isFailure) console.error(error);
    const { status, body } = refusal ?? failure;
    const answer = c.json(body, status);
    await Promise.resolve()
      .then(() => onAnswered?.({ status, code: body.code, route: declaredRoute(c), error, isFailure }, c))
      .catch((hookError: unknown) => console.error(hookError));
    return answer;
  };

export const answerNotFound = (c: Context): Response =>
  c.json({ code: guardCodes.notFound, message: "Nothing here." }, 404);
