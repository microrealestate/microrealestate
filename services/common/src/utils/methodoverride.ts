import type { NextFunction, Request, RequestHandler, Response } from 'express';
import methods from 'methods';
import vary from 'vary';

const HEADER_NAME = 'X-HTTP-Method-Override';

declare global {
  namespace Express {
    interface Request {
      originalMethod?: string;
    }
  }
}

export default function methodOverride(): RequestHandler {
  return function methodOverrideMiddleware(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    req.originalMethod = req.originalMethod || req.method;

    if (req.originalMethod !== 'POST') {
      return next();
    }

    const headerValue = req.headers[HEADER_NAME.toLowerCase()];

    if (headerValue) {
      const headerString = Array.isArray(headerValue)
        ? headerValue[0]
        : headerValue;

      if (headerString) {
        const method = headerString.includes(',')
          ? headerString.split(',')[0]?.trim()
          : headerString.trim();

        if (method && isValidMethod(method)) {
          req.method = method.toUpperCase();
          vary(res, HEADER_NAME);
        }
      }
    }

    next();
  };
}

function isValidMethod(method: string): boolean {
  return (
    typeof method === 'string' &&
    methods.map((m) => m.toUpperCase()).includes(method.toUpperCase())
  );
}
