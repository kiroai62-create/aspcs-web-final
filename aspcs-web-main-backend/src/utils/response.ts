import { Response } from "express";

export interface ApiResponseShape<T> {
  data: T;
  message: string;
  success: boolean;
  timestamp: string;
}

export interface PaginatedShape<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  page: number;
  size: number;
  first: boolean;
  last: boolean;
}

/** Wraps any payload in the ApiResponse<T> shape the frontend expects. */
export function apiResponse<T>(data: T, message = "OK"): ApiResponseShape<T> {
  return {
    data,
    message,
    success: true,
    timestamp: new Date().toISOString(),
  };
}

/** Builds a Spring-style Page<T> object. */
export function paginate<T>(
  content: T[],
  totalElements: number,
  page: number,
  size: number
): PaginatedShape<T> {
  const totalPages = size > 0 ? Math.ceil(totalElements / size) : 0;
  return {
    content,
    totalElements,
    totalPages,
    page,
    size,
    first: page === 0,
    last: page >= totalPages - 1 || totalPages === 0,
  };
}

export function sendOk<T>(res: Response, data: T, message = "OK", status = 200) {
  return res.status(status).json(apiResponse(data, message));
}

export function sendCreated<T>(res: Response, data: T, message = "Created") {
  return sendOk(res, data, message, 201);
}
