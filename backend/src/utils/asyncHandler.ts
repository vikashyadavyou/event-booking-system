import type { Request, RequestHandler, Response } from "express";
import type { ParamsDictionary } from "express-serve-static-core";

export const asyncHandler = <
  Params extends ParamsDictionary = ParamsDictionary,
  ResponseBody = unknown,
  RequestBody = unknown
>(
  controller: (
    req: Request<Params, ResponseBody, RequestBody>,
    res: Response<ResponseBody>
  ) => Promise<unknown>
): RequestHandler<Params, ResponseBody, RequestBody> =>
  (req, res, next) => {
    void controller(req, res).catch(next);
  };
